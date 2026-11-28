<?php
// Endpoint: login / who am I / logout.
require_once '_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {

    // POST login.php  body: {"username": "secretary", "password": "..."}
    case 'POST':
        $in = body();
        $username = trim($in['username'] ?? '');
        $password = $in['password'] ?? '';
        if ($username === '' || $password === '')
            fail('Username and password are required.', 422);

        $st = $pdo->prepare('SELECT id, username, password_hash, full_name, role, is_verified FROM users WHERE username = ?');
        $st->execute([$username]);
        $u = $st->fetch();

        // same message for wrong user or wrong password, so nobody can guess usernames
        if (!$u || !password_verify($password, $u['password_hash']))
            fail('Invalid username or password.', 401);

        session_regenerate_id(true);
        $_SESSION['user_id'] = $u['id'];
        unset($u['password_hash']);
        respond(['message' => 'Logged in.', 'user' => $u]);

    // GET login.php  -> who am I
    case 'GET':
        respond(['user' => require_login()]);

    // DELETE login.php  -> logout
    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        respond(['message' => 'Logged out.']);

    default:
        fail('Method not allowed.', 405);
}