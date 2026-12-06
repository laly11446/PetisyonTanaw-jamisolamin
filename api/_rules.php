<?php
// Helper: every rule from the README. Never called directly.
require_once '_auth.php';

// Rule 3: secretary only (also used for rule 2)
function require_secretary(array $user): void
{
    if ($user['role'] !== 'secretary')
        fail('Only the barangay secretary can do this.', 403);
}

// Rule 4: verified residents only
function require_verified_resident(array $user): void
{
    if ($user['role'] !== 'resident')
        fail('Only residents can do this.', 403);
    if ((int) $user['is_verified'] !== 1)
        fail('Your account is not verified yet.', 403);
}

function get_petition(int $id): array
{
    global $pdo;
    $st = $pdo->prepare('SELECT * FROM petitions WHERE id = ?');
    $st->execute([$id]);
    $p = $st->fetch();
    if (!$p)
        fail('Petition not found.', 404);
    return $p;
}

// Rule 5: one signature per resident per petition
function require_not_signed(int $petitionId, int $residentId): void
{
    global $pdo;
    $st = $pdo->prepare('SELECT 1 FROM signatures WHERE petition_id = ? AND resident_id = ?');
    $st->execute([$petitionId, $residentId]);
    if ($st->fetch())
        fail('You already signed this petition.', 409);
}

// Petitions that are no longer open cannot receive signatures
function require_open(array $petition): void
{
    if ($petition['status'] !== 'open')
        fail('This petition is no longer open for signing.', 409);
}

// Rules 6 and 7: removing a signature
function require_can_remove(array $signature, array $petition, array $user): void
{
    if ((int) $signature['resident_id'] !== (int) $user['id'])
        fail('You can remove only your own signature.', 403);
    // locked once the petition leaves 'open' (forwarded, under_review, approved, ...)
    if ($petition['status'] !== 'open')
        fail('This petition was already forwarded; signatures are locked.', 409);
}

// Rule 8: auto-forward when threshold is reached
function forward_if_threshold_reached(int $petitionId): bool
{
    global $pdo;
    $p = get_petition($petitionId);
    $st = $pdo->prepare('SELECT COUNT(*) FROM signatures WHERE petition_id = ?');
    $st->execute([$petitionId]);
    if ($p['status'] === 'open' && (int) $st->fetchColumn() >= (int) $p['signature_threshold']) {
        $pdo->prepare("UPDATE petitions SET status = 'forwarded' WHERE id = ?")->execute([$petitionId]);
        return true;
    }
    return false;
}