package ldap

import (
	"strings"
)

// MaxExtraAttributes caps ConnectionProfile.ExtraAttributes.
const MaxExtraAttributes = 100

// maxExtraAttributeLen caps the length of one attribute description.
const maxExtraAttributeLen = 128

// ValidAttributeDescription reports whether s is an attribute description
// (RFC 4512 §2.5): a name (letter, then letters, digits and hyphens) or a
// numeric OID, each optionally followed by ;options. "*", "+" and "1.1" are
// search selectors, not attributes, and are refused.
func ValidAttributeDescription(s string) bool {
	if s == "" || len(s) > maxExtraAttributeLen || s == "1.1" {
		return false
	}
	base, opts, hasOpts := strings.Cut(s, ";")
	if !validAttrBase(base) {
		return false
	}
	if !hasOpts {
		return true
	}
	for _, o := range strings.Split(opts, ";") {
		if o == "" {
			return false
		}
		for i := 0; i < len(o); i++ {
			if !isAttrChar(o[i]) {
				return false
			}
		}
	}
	return true
}

func isAttrChar(c byte) bool {
	return c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == '-'
}

func validAttrBase(b string) bool {
	if b == "" {
		return false
	}
	if b[0] >= '0' && b[0] <= '9' { // numeric OID: digits separated by single dots
		prevDot := true
		for i := 0; i < len(b); i++ {
			switch {
			case b[i] == '.':
				if prevDot {
					return false
				}
				prevDot = true
			case b[i] >= '0' && b[i] <= '9':
				prevDot = false
			default:
				return false
			}
		}
		return !prevDot
	}
	if !(b[0] >= 'a' && b[0] <= 'z' || b[0] >= 'A' && b[0] <= 'Z') {
		return false
	}
	for i := 1; i < len(b); i++ {
		if !isAttrChar(b[i]) {
			return false
		}
	}
	return true
}

// NormalizeExtraAttributes trims the names, drops empty, duplicate (case
// insensitive) and invalid ones and keeps at most MaxExtraAttributes, in the
// order given. The result is nil when nothing is left.
func NormalizeExtraAttributes(in []string) []string {
	var out []string
	seen := map[string]bool{}
	for _, raw := range in {
		a := strings.TrimSpace(raw)
		key := strings.ToLower(a)
		if !ValidAttributeDescription(a) || seen[key] {
			continue
		}
		seen[key] = true
		out = append(out, a)
		if len(out) == MaxExtraAttributes {
			break
		}
	}
	return out
}

// RequestedAttrs is the attribute list for reading one entry: every user
// attribute ("*"), every operational attribute the server returns for "+"
// (RFC 3673) and the extra attributes by name. Servers that only return
// constructed or operational attributes when they are named get them this
// way; names a server does not know are ignored by it (RFC 4511 §4.5.1.8).
func RequestedAttrs(extra []string) []string {
	return append([]string{"*", "+"}, NormalizeExtraAttributes(extra)...)
}
