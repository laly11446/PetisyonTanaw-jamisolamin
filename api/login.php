<?php
require_once '_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'POST':
        $in = body();
        $username = trim($in['username'] ?? '');
        $password = $in['password'] ?? '';
        if ($username === '' || $password === '')
            fail('Username and password are required.', 422);

        $st = $pdo->prepare('SELECT id, username, password_hash, full_name, role, is_verified, last_login FROM users WHERE username = ?');
        $st->execute([$username]);
        $u = $st->fetch();

        if (!$u || !password_verify($password, $u['password_hash']))
            fail('Invalid username or password.', 401);

        // Record last login
        $pdo->prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?')->execute([$u['id']]);

        session_regenerate_id(true);
        $_SESSION['user_id'] = $u['id'];
        unset($u['password_hash']);
        respond(['message' => 'Logged in.', 'user' => $u]);

    case 'GET':
        respond(['user' => require_login()]);

    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        respond(['message' => 'Logged out.']);

    default:
        fail('Method not allowed.', 405);
}