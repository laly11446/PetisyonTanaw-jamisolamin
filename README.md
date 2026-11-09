## My system: PetisyonTanaw – Barangay Petitions

**Developer:** Lily Jamisolamin (BSIT-3C)

### The problem in my own words

Some residents use paper to collect signatures when they want the barangay to solve problems in their community, such as broken streetlights or the need for speed bumps. Sometimes, people sign more than once, and it is hard for the barangay to count the signatures correctly. PetisyonTanaw will make this process easier by allowing residents to create petitions and sign them online using verified accounts.

### Roles

| Role | What they can do |
|---|---|
| Barangay Secretary | Check and approve resident accounts, manage petitions, and post updates about petition progress. |
| Resident | Create petitions, view other petitions, sign petitions, and remove their own signatures. |

### Resources (my database tables)

| Resource | Fields |
|---|---|
| Petitions | id, resident_id, title, description, location, signature_threshold, status, created_at |
| Signatures | id, petition_id, resident_id, signed_at |
| Status Updates | id, petition_id, secretary_id, status, message, created_at |

### Key feature

Each verified resident can only sign a petition once. When a petition gets enough signatures, the system will automatically send it to the barangay council for review. PHP will check if the resident is verified and has not signed before. This is important because checking only in React is not enough to prevent people from breaking the rules.

### Rules (who can do what)

- Only the barangay secretary can approve resident accounts and post petition updates.
- Residents must have verified accounts before they can sign a petition.
- Each resident can only sign the same petition once.
- Residents can create their own petitions and remove only their own signatures.
- When a petition gets enough signatures, it will automatically be forwarded to the barangay council.
- Users must log in before using the system.
- The PHP API will check if users have permission before allowing them to do certain actions.