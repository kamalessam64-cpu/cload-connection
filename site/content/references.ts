type Bi = { ar: string; en: string };

export type ReferenceOrg = { id: "nasm" | "nsca"; short: string; name: Bi; url: string };

// Organizations Peak cites as general references. Listing them is not an affiliation or endorsement.
export const referenceOrgs: ReferenceOrg[] = [
  {
    id: "nasm",
    short: "NASM",
    name: { ar: "الأكاديمية الوطنية للطب الرياضي (NASM)", en: "National Academy of Sports Medicine (NASM)" },
    url: "https://www.nasm.org/",
  },
  {
    id: "nsca",
    short: "NSCA",
    name: { ar: "الرابطة الوطنية للقوة والتكييف (NSCA)", en: "National Strength and Conditioning Association (NSCA)" },
    url: "https://www.nsca.com/",
  },
];
