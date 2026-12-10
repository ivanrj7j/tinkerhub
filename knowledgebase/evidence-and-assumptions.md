# Evidence and assumptions

Keep observations, external research, and product assumptions distinct. Add dates and sources as the team gathers better evidence.

## Nurse-informed context

- The founder discussed the ward problem and early product plan with their mother, who is a nurse.
- This provides practitioner-informed context for the workflow.
- It does not by itself validate the exact ward size, task miss rate, hospital demand, purchasing authority, or willingness to adopt the product.

## External research consulted in this conversation

- India’s National Accreditation Board for Hospitals and Healthcare Providers describes hospital digital implementation as involving planning, data migration/testing, staff training/change management, infrastructure setup, and go-live support: [NABH Digital Toolkit for Hospitals](https://nabh.co/digital-toolkit-for-hospitals/).
- HL7 FHIR Location describes hierarchical location modeling, including examples of hospital locations and beds: [FHIR Location](https://hl7.org/fhir/location.html).
- Nursing medication-administration guidance says room number must not be used as patient identifier and describes use of patient identifiers: [NCBI Bookshelf, Medication Administration](https://www.ncbi.nlm.nih.gov/sites/books/NBK593215/).
- A hospital bedside-scanning description explains checking the patient wristband and medication against the electronic prescription and medication record: [UZ Leuven bedside scanning](https://www.uzleuven.be/en/bedsidescanning).

## Assumptions to validate

- The 2-nurse / 41-bed scenario reflects a real target ward’s staffing and workload.
- Task misses/delays are frequent enough, and visible enough, for a coordination board to help.
- Staff can keep a shared board current during busy shifts without adding burdensome data entry.
- The central screen can be placed where it is useful while protecting sensitive information.
- A charge nurse has authority to review and confirm automated assignment suggestions.
- Historical task data can be accessed, cleaned, and used appropriately in a real deployment.
- A hospital or ward would adopt a separate coordination tool alongside its existing processes.

## Related nodes

- [Product objective](product-objective.md)
- [Decisions and constraints](decisions-and-constraints.md)
