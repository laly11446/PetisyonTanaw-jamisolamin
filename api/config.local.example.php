<?php
// LOCAL ONLY. Copy this file to config.local.php (same folder) and edit it.
// config.local.php is ignored by git, so your local password never reaches GitHub.
// On the server, use its config.php or set DB_HOST, DB_NAME, DB_USER, and DB_PASS.
return [
    'db_host' => '127.0.0.1',
    'db_name' => 'petisyontanaw_db',   // create this database in phpMyAdmin, then import database.sql
    'db_user' => 'root',
    'db_pass' => '',              // XAMPP default is empty
];
