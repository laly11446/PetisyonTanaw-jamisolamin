-- PetisyonTanaw – Barangay Petitions
-- Matches the real tables in phpMyAdmin (petisyontanaw_db) and the PHP API in api/.
-- Import in phpMyAdmin: click petisyontanaw_db first, then Import tab > choose this file > Go.
-- (No CREATE DATABASE or USE lines on purpose: the server picks the database for you.)
-- WARNING: this resets the 4 tables below (demo data only).
-- All demo accounts use the password:  demo@123

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS status_updates;
DROP TABLE IF EXISTS signatures;
DROP TABLE IF EXISTS petitions;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- USERS (login) ----------
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('secretary','resident') NOT NULL,
  is_verified   TINYINT(1) NOT NULL DEFAULT 0,      -- 0 = pending, 1 = approved by the secretary
  last_login    DATETIME NULL,                      -- set by login.php every time the user logs in
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------- PETITIONS ----------
CREATE TABLE petitions (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  resident_id         INT NOT NULL,
  title               VARCHAR(150) NOT NULL,
  description         TEXT NOT NULL,
  location            VARCHAR(150) NOT NULL,
  signature_threshold INT NOT NULL DEFAULT 5,
  status              ENUM('open','forwarded','under_review','approved','rejected','completed') NOT NULL DEFAULT 'open',
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES users(id)
);

-- ---------- SIGNATURES ----------
CREATE TABLE signatures (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  petition_id INT NOT NULL,
  resident_id INT NOT NULL,
  signed_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_sign_per_petition (petition_id, resident_id),   -- DB safety net; PHP checks first
  FOREIGN KEY (petition_id) REFERENCES petitions(id) ON DELETE CASCADE,
  FOREIGN KEY (resident_id) REFERENCES users(id)
);

-- ---------- STATUS UPDATES ----------
CREATE TABLE status_updates (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  petition_id  INT NOT NULL,
  secretary_id INT NOT NULL,
  status       ENUM('forwarded','under_review','approved','rejected','completed') NOT NULL,
  message      TEXT NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (petition_id)  REFERENCES petitions(id) ON DELETE CASCADE,
  FOREIGN KEY (secretary_id) REFERENCES users(id)
);

-- ---------- SAMPLE DATA ----------
INSERT INTO users (id, full_name, username, email, password_hash, role, is_verified) VALUES
(1, 'Barangay Secretary', 'secretary',  'secretary@petisyontanaw.com', '$2y$10$HcaGa4fEM/AV/KeXxvL4Q.9TlOFz.PaJthV/BR3eSuZYDYnmOI4IW', 'secretary', 1),
(2, 'Lily Jamisolamin',   'lily',       'lily@example.com',            '$2y$10$HcaGa4fEM/AV/KeXxvL4Q.9TlOFz.PaJthV/BR3eSuZYDYnmOI4IW', 'resident',  1),
(3, 'Unverified Resident','unverified', 'unverified@example.com',      '$2y$10$HcaGa4fEM/AV/KeXxvL4Q.9TlOFz.PaJthV/BR3eSuZYDYnmOI4IW', 'resident',  0),  -- should FAIL to sign or create
(4, 'Maria Santos',       'maria',      'maria@example.com',           '$2y$10$HcaGa4fEM/AV/KeXxvL4Q.9TlOFz.PaJthV/BR3eSuZYDYnmOI4IW', 'resident',  1),
(5, 'Juan Dela Cruz',     'juan',       'juan@example.com',            '$2y$10$HcaGa4fEM/AV/KeXxvL4Q.9TlOFz.PaJthV/BR3eSuZYDYnmOI4IW', 'resident',  1);

INSERT INTO petitions (id, resident_id, title, description, location, signature_threshold, status) VALUES
(1, 2, 'Repair Broken Streetlights',   'Residents are requesting the repair of broken streetlights along the main road.', 'Barangay Main Road',   3, 'open'),
(2, 4, 'Install Speed Bumps',          'Residents are requesting speed bumps to prevent road accidents near the school.',   'Barangay School Zone', 2, 'forwarded'),
(3, 5, 'Clean the Community Drainage', 'Residents are requesting regular drainage cleaning to prevent flooding.',            'Barangay Riverside',   5, 'open');

INSERT INTO signatures (petition_id, resident_id) VALUES
(1, 2),   -- joseph signed petition 1 (a second sign by joseph should FAIL)
(1, 4),   -- maria signed petition 1 -> 2/3, one more valid sign auto-forwards it
(2, 4),
(2, 5);   -- petition 2 already reached 2/2 and is forwarded (signatures locked)

INSERT INTO status_updates (petition_id, secretary_id, status, message) VALUES
(2, 1, 'forwarded', 'Threshold reached. Petition forwarded to the Barangay Council.');

-- ---------- POSTMAN PROOF (not run on import) ----------
-- juan   POST signature.php {petition_id:1}   -> 201, 3/3, petition 1 becomes 'forwarded'   (key feature)
-- joseph   POST signature.php {petition_id:1}   -> 409 already signed                          (Rule 5)
-- unverified POST signature.php {petition_id:1} -> 403 account not verified                  (Rule 4)
-- maria  DELETE signature.php?petition_id=2   -> 409 locked, petition is no longer open     (Rule 7)
-- joseph  POST status_update.php               -> 403 secretary only                          (Rule 3)
-- joseph   GET  user.php                        -> 403 secretary only                          (Rule 2)