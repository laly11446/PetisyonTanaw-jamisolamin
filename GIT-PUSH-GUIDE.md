# GIT PUSH GUIDE: Staging → Production

**Project:** PetisyonTanaw (Barangay Petitions)  
**Developer:** Lily Jamisolamin (BSIT-3C)  
**Deadline:** Friday, December 4  
**Instructor:** Ask for the IT304 Final Project Rubric (100 points)

---

## 🌟 BIG PICTURE

Your code runs in **two places**:

1. **Your laptop (XAMPP)** — you are the **OWNER** of MySQL. You can do anything. "It works on my laptop" proves nothing.

2. **Instructor's private server** — you are a **TENANT**. You have ONE database and ONE MySQL user. You can create tables inside your database, nothing more.

> **Rule:** Write everything for the **tenant case**, so it works in both places with **no edits**. Settings that differ (database name, user, password) come from a config file, never from the code.

---

## 📡 GITHUB WORKFLOW

| Branch | Destination | What Happens |
|--------|-------------|--------------|
| `dev` | **Staging site** | Every push to `dev` automatically deploys to the staging site |
| `main` | **Production site** | After PR merge, `main` automatically deploys to the public site |

---

## 📋 STEP-BY-STEP: HOW TO PUSH

### STEP 1: Work on Your Local Laptop

1. **XAMPP:** Start Apache and MySQL
2. **Database:** Create `petisyontanaw_db` in phpMyAdmin (as root)
3. **Import:** `database.sql` → Import in phpMyAdmin (click your database first!)
4. **Develop:** Make your changes (API, frontend, database)
5. **Test:** Visit `http://localhost:8080` (or your Vite dev server)

### STEP 2: Commit Locally

```bash
# Check git status
git status

# Add changed files (include ALL new/modified files)
git add .
# Or add specific files
git add api/petitions.php frontend/src/Petitions.jsx

# Commit with a descriptive message
git commit -m "feat: add petition status update with auto-forward"

# Or if this is your first commit
git commit -m "init: PetisyonTanaw project structure"
```

### STEP 3: Push to GitHub

```bash
# Push dev branch (goes to staging)
git push origin dev

# Or push main branch (goes to production after PR)
git push origin main
```

### STEP 4: Verify on GitHub

1. Go to GitHub.com → Your repo
2. Check the **Actions** or **Deployments** tab
3. Confirm:
   - `dev` push → staging site updates
   - PR to `main` → production deployment

---

## 🎯 BRANCH STRATEGY

### Branch `dev` (Staging)

- **Daily work happens here**
- Push frequently to trigger staging deployments
- Merge to `main` only when a feature is complete and tested
- **Never push directly to `main`** without a PR

### Branch `main` (Production)

- Created from PR merges only
- Every commit to `auto-deploys` to the public site
- Tag releases here for grading

---

## 📤 PUSH EXAMPLES

### Push to dev (staging):

```bash
git checkout dev        # switch to dev branch
git pull origin dev     # get latest changes
git add .               # stage all changes
git commit -m "fix: auto-forward threshold reached at 3 signatures"
git push origin dev     # auto-deploys to staging site
```

### Push to main (production) — AFTER PR:

```bash
# 1. Create a Pull Request on GitHub:
#    dev branch → main branch
#    Title: "Add petition status updates"
#    Description: Explains the key feature

# 2. After PR approval and merge:
git checkout main
git pull origin main
# main auto-deploys to production site
```

---

## ⚠️ COMMON MISTAKES (AND HOW TO FIX THEM)

| Mistake | Why It Fails on Server | Fix |
|---------|----------------------|-----|
| Hardcoding `http://localhost` in API calls | Only works on your laptop | Use relative paths: `api.get('petitions.php')` |
| Hardcoded `root` MySQL user | Server gives you ONE tenant user | Config loads from `config.local.php` / server config |
| `CREATE DATABASE` in `database.sql` | Server already gives empty database | Remove `CREATE DATABASE`, use `SET FOREIGN_KEY_CHECKS = 0; DROP TABLE IF EXISTS` |
| `USE database_name` statement | Server has one database, you can't switch | Remove all `USE` statements from `database.sql` |
| Duplicate PUT/GET handlers in PHP | Only last one executes; unpredictable | Consolidate into single handler (✅ already fixed) |
| Passwords in plain text | Server inspects code; security violation | Use `password_hash()` and `password_verify()` (✅ already in code) |
| `exec`, `shell_exec`, `system` functions | Disabled on server; timeout 30s | Remove any such calls; use PHP built-ins only |

---

## 📝 COMMIT MESSAGE TEMPLATE

```
<type>: <subject>

# If the fix is for the tenant server, add:
- Tenant-safe: uses config file, no hardcoded credentials

# Types:
feat:     New feature (e.g., auto-forward threshold)
fix:      Bug fix (e.g., duplicate PUT handler)
docs:     Documentation update
style:    Formatting, missing semi-colons
refactor:   Code restructuring (no behavior change)
test:     Adding missing tests
chore:    Maintenance tasks
```

**Example:**
```
feat: add signature enforcement with auto-forward
- Tenant-safe: config-based DB connection, no localhost hardcoding
- PHP: require_not_signed() + forward_if_threshold_reached() in _rules.php
- Frontend: api.post('signature.php') with error handling
```

---

## 🔍 BEFORE YOU PUSH: CHECKLIST

- [ ] Code works on laptop with XAMPP + `database.sql` imported
- [ ] No `CREATE DATABASE` or `DROP DATABASE` in `database.sql`
- [ ] No `USE` statements in `database.sql`
- [ ] No hardcoded `http://localhost` or port numbers in frontend
- [ ] No hardcoded database host/user/password in API files
- [ ] All passwords use `password_hash()` (bcrypt)
- [ ] All queries use prepared statements (`?` placeholders)
- [ ] No `exec`, `shell_exec`, `system` functions
- [ ] Duplicate PUT/GET handlers consolidated (✅ petitions.php fixed)
- [ ] `.gitignore` includes `config.local.php`
- [ ] Commit message includes feature description
- [ ] `config.local.example.php` exists (never commit `config.local.php`)

---

## 📞 NEED HELP?

- **Git issues:** Ask your instructor or check Git documentation
- **Database errors:** Make sure you imported `database.sql` into your `petisyontanaw_db` in phpMyAdmin
- **Deployment doesn't trigger:** Check GitHub Actions tab; ensure you pushed to the correct branch
- **Grade rubric:** Ask your instructor for the IT304 Final Project Rubric (100 points)

---

*Happy coding! 🌺 PetisyonTanaw — making barangay participation easier for everyone.*