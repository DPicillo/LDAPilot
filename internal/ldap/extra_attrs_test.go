package ldap

import (
	"reflect"
	"testing"
)

func TestNormalizeExtraAttributes(t *testing.T) {
	got := NormalizeExtraAttributes([]string{" pwdChangedTime ", "PWDCHANGEDTIME", "", "*", "+", "1.1", "bad name", "2.5.18.1", "1..2", "x;lang-de", "x;", "9abc", "msDS-UserPasswordExpiryTimeComputed"})
	want := []string{"pwdChangedTime", "2.5.18.1", "x;lang-de", "msDS-UserPasswordExpiryTimeComputed"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
	if NormalizeExtraAttributes(nil) != nil || NormalizeExtraAttributes([]string{"*"}) != nil {
		t.Fatal("nothing left must be nil")
	}
}

func TestRequestedAttrs(t *testing.T) {
	if got := RequestedAttrs(nil); !reflect.DeepEqual(got, []string{"*", "+"}) {
		t.Fatalf("no extras: %v", got)
	}
	if got := RequestedAttrs([]string{"pwdChangedTime"}); !reflect.DeepEqual(got, []string{"*", "+", "pwdChangedTime"}) {
		t.Fatalf("extras: %v", got)
	}
}
