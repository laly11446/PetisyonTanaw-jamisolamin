## My system: PetisyonTanaw – Barangay Petitions

**Developer:** Lily Jamisolamin (BSIT-3C)

### The problem in my own wordsgit

Some residents use paper to collect signatures when they want the barangay to solve problems in their community, such as broken streetlights or the need for speed bumps. Sometimes, people sign more than once, and it is hard for the barangay to count the signatures correctly. PetisyonTanaw will make this process easier by allowing residents to create petitions and sign them online using verified accounts.

### Roles

| Role | What they can do |
|---|---|
| Barangay Secretary | Check and approve resident accounts, manage petitions, and post updates about petition progress. |
| Resident | Create petitions, view other petitions, sign petitions, and remove their own signatures. |

### Resources (my database tables)

| Resource | Fields |
|---|---|
| Users (login) | id, full_name, username, email, password_hash, role (`secretary`/`resident`), is_verified (0 = pending, 1 = approved), last_login, created_at |
| Petitions | id, resident_id, title, description, location, signature_threshold, status (`open`/`forwarded`/`under_review`/`approved`/`rejected`/`completed`), created_at |
| Signatures | id, petition_id, resident_id, signed_at |
| Status Updates | id, petition_id, secretary_id, status (`forwarded`/`under_review`/`approved`/`rejected`/`completed`), message, created_at |

### Key feature

Each verified resident can only sign a petition once. When a petition gets enough signatures, the system will automatically send it to the barangay council for review. PHP will check if the resident is verified and has not signed before. This is important because checking only in React is not enough to prevent people from breaking the rules.

### Rules (who can do what)

1. Users must log in before using the system.
2. New resident accounts start unverified (`is_verified = 0`). Only the barangay secretary can approve them.
3. Only the barangay secretary can post petition updates.
4. Only verified residents can create or sign petitions.
5. Each resident can sign the same petition only once.
6. Residents can remove only their own signatures.
7. A signature cannot be removed once its petition is no longer `open` (forwarded, under review, approved, and so on).
8. When a petition reaches its signature threshold, it is automatically forwarded to the barangay council (status becomes `forwarded`).
9. The PHP API checks permissions before every action, not only React.

