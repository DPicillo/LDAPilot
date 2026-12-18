//go:build extralab

package ldap

// Profile.ExtraAttributes against the three servers of the test lab
// (cd docker && docker compose up -d). Not part of the normal test run:
//
//	go test -tags extralab -run TestExtraLab -v ./internal/ldap

import (
	"strings"
	"testing"

	"github.com/dpicillo/LDAPilot/internal/models"
)

type extraLabCase struct {
	name    string
	profile models.ConnectionProfile
	dn      string
	// extra is requested by name and must be present with it; namedOnly:
	// the server returns it only when named, so it must be absent without.
	extra     string
	namedOnly bool
	// schemaHas is an operational attribute type the schema must offer.
	schemaHas string
	// timeAttr is a date attribute whose schema syntax must be Generalized
	// Time: the entry editor shows attributes of that syntax as dates.
	timeAttr string
}

func extraLabCases() []extraLabCase {
	return []extraLabCase{
		{
			name: "Samba AD",
			profile: models.ConnectionProfile{
				ID: "lab-ad", Host: "localhost", Port: 2636, TLSMode: models.TLSSSL, TLSSkipVerify: true,
				BaseDN: "DC=ad,DC=ldapilot,DC=lab", AuthMethod: models.AuthSimple,
				BindDN: "Administrator@ad.ldapilot.lab", Password: "LDAPilot!2026", PageSize: 500, Timeout: 30,
			},
			dn:        "CN=Administrator,CN=Users,DC=ad,DC=ldapilot,DC=lab",
			extra:     "msDS-UserPasswordExpiryTimeComputed",
			namedOnly: true,
			timeAttr:  "whenCreated",
		},
		{
			name: "389 Directory Server",
			profile: models.ConnectionProfile{
				ID: "lab-389", Host: "localhost", Port: 4389, TLSMode: models.TLSNone,
				BaseDN: "dc=dirsrv,dc=ldapilot,dc=lab", AuthMethod: models.AuthSimple,
				BindDN: "cn=Directory Manager", Password: "Admin12345", PageSize: 500, Timeout: 30,
			},
			dn:        "uid=klaus.guenther,ou=Engineering,ou=People,dc=dirsrv,dc=ldapilot,dc=lab",
			extra:     "numSubordinates",
			namedOnly: true,
			schemaHas: "createTimestamp",
			timeAttr:  "createTimestamp",
		},
		{
			name: "OpenLDAP",
			profile: models.ConnectionProfile{
				ID: "lab-ol", Host: "localhost", Port: 389, TLSMode: models.TLSNone,
				BaseDN: "dc=demo,dc=ldapilot,dc=local", AuthMethod: models.AuthSimple,
				BindDN: "cn=admin,dc=demo,dc=ldapilot,dc=local", Password: "admin", PageSize: 500, Timeout: 30,
			},
			dn:        "uid=klaus.guenther,ou=Engineering,ou=People,dc=demo,dc=ldapilot,dc=local",
			extra:     "entryDN", // "+" returns every operational attribute here: nothing may break or double
			schemaHas: "createTimestamp",
			timeAttr:  "createTimestamp",
		},
	}
}

func hasAttr(e *models.LDAPEntry, name string) bool {
	for _, a := range e.Attributes {
		if strings.EqualFold(a.Name, name) && len(a.Values) > 0 {
			return true
		}
	}
	return false
}

func TestExtraLab(t *testing.T) {
	for _, tc := range extraLabCases() {
		t.Run(tc.name, func(t *testing.T) {
			c := NewClient(tc.profile)
			if err := c.Connect(); err != nil {
				t.Fatalf("connect: %v", err)
			}
			defer c.Close()

			plain, err := c.GetEntry(tc.dn)
			if err != nil {
				t.Fatalf("GetEntry without extras: %v", err)
			}
			t.Logf("without extras: %d attributes, %s present=%v", len(plain.Attributes), tc.extra, hasAttr(plain, tc.extra))

			// The setting reaches a live connection the way Save does it.
			p := tc.profile
			p.ExtraAttributes = []string{tc.extra, "noSuchAttributeXyz", "bad name", "*"}
			c.applySettings(p)
			if got := c.Profile().ExtraAttributes; len(got) != 2 || got[0] != tc.extra || got[1] != "noSuchAttributeXyz" {
				t.Fatalf("normalized extras = %v", got)
			}
			withExtra, err := c.GetEntry(tc.dn)
			if err != nil {
				t.Fatalf("GetEntry with extras (unknown names must be ignored by the server): %v", err)
			}
			t.Logf("with extras: %d attributes, %s present=%v", len(withExtra.Attributes), tc.extra, hasAttr(withExtra, tc.extra))
			if tc.namedOnly && hasAttr(plain, tc.extra) {
				t.Errorf("%s is returned without naming it: pick another attribute for this case", tc.extra)
			}
			n := 0
			for _, a := range withExtra.Attributes {
				if strings.EqualFold(a.Name, tc.extra) {
					n++
				}
			}
			if n > 1 {
				t.Errorf("%s appears %d times", tc.extra, n)
			}
			if !hasAttr(withExtra, tc.extra) {
				t.Errorf("%s not returned although requested by name", tc.extra)
			}
			if hasAttr(withExtra, "noSuchAttributeXyz") {
				t.Errorf("an unknown attribute appeared")
			}
			if len(withExtra.Attributes) < len(plain.Attributes) {
				t.Errorf("extras removed attributes: %d < %d", len(withExtra.Attributes), len(plain.Attributes))
			}

			schema, err := c.GetSchema()
			if err != nil {
				t.Fatalf("schema: %v", err)
			}
			var ops []string
			for _, a := range schema.Attributes {
				if a.Usage != "" && !strings.EqualFold(a.Usage, "userApplications") {
					ops = append(ops, a.Name)
				}
			}
			t.Logf("schema: %d attribute types, %d operational", len(schema.Attributes), len(ops))
			if tc.timeAttr != "" {
				syntax := ""
				for _, a := range schema.Attributes {
					if strings.EqualFold(a.Name, tc.timeAttr) {
						syntax = a.Syntax
					}
				}
				t.Logf("%s syntax = %q", tc.timeAttr, syntax)
				if strings.Split(syntax, "{")[0] != "1.3.6.1.4.1.1466.115.121.1.24" {
					t.Errorf("%s: syntax %q is not Generalized Time", tc.timeAttr, syntax)
				}
			}
			if tc.schemaHas != "" {
				found := false
				for _, n := range ops {
					found = found || strings.EqualFold(n, tc.schemaHas)
				}
				if !found {
					t.Errorf("schema does not offer %s as operational", tc.schemaHas)
				}
			}
		})
	}
}
