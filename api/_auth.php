<?php
// Helper: who is logged in. Never called directly.
require_once __DIR__ . '/db.php';

function current_user(): ?array
{
    global $pdo;
    if (empty($_SESSION['user_id']))
        return null;
    $st = $pdo->prepare('SELECT id, username, full_name, role, is_verified FROM users WHERE id = ?');
    $st->execute([$_SESSION['user_id']]);
    return $st->fetch() ?: null;
}

// Rule 1: must be logged in
function require_login(): array
{
    $user = current_user();
    if (!$user)
        fail('Please log in first.', 401);
    return $user;
}

// ---------- Short names used by petitions.php ----------
function requireLogin(): array
{
    return require_login();
}

function requireRole(string $role): array
{
    $user = require_login();
    if ($user['role'] !== $role)
        fail('You are not allowed to do this.', 403);
    return $user;
}

function getUserId(): int
{
    return (int) require_login()['id'];
}