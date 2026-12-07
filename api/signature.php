<?php
require_once '_rules.php';

$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $petitionId = (int) ($_GET['petition_id'] ?? 0);
        $petition = get_petition($petitionId);
        $st = $pdo->prepare('SELECT COUNT(*) FROM signatures WHERE petition_id = ?');
        $st->execute([$petitionId]);
        $count = (int) $st->fetchColumn();
        $st = $pdo->prepare('SELECT 1 FROM signatures WHERE petition_id = ? AND resident_id = ?');
        $st->execute([$petitionId, $user['id']]);
        respond([
            'petition_id' => $petitionId,
            'signatures' => $count,
            'threshold' => (int) $petition['signature_threshold'],
            'status' => $petition['status'],
            'i_signed' => (bool) $st->fetch(),
        ]);

    case 'POST':
        $petitionId = (int) (body()['petition_id'] ?? 0);
        require_verified_resident($user);
        $petition = get_petition($petitionId);
        require_open($petition);
        require_not_signed($petitionId, (int) $user['id']);

        try {
            $pdo->prepare('INSERT INTO signatures (petition_id, resident_id) VALUES (?, ?)')
                ->execute([$petitionId, $user['id']]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000')
                fail('You already signed this petition.', 409);
            throw $e;
        }

        $forwarded = forward_if_threshold_reached($petitionId);
        respond(['message' => 'Signed.', 'forwarded' => $forwarded], 201);

    case 'PUT':
        $petitionId = (int) (body()['petition_id'] ?? 0);
        require_verified_resident($user);
        $petition = get_petition($petitionId);

        $st = $pdo->prepare('SELECT 1 FROM signatures WHERE petition_id = ? AND resident_id = ?');
        $st->execute([$petitionId, $user['id']]);
        $alreadySigned = (bool) $st->fetch();

        if ($alreadySigned) {
            if ($petition['status'] !== 'open') {
                fail('This petition was already forwarded; signatures are locked.', 409);
            }
            $st = $pdo->prepare('SELECT id FROM signatures WHERE petition_id = ? AND resident_id = ?');
            $st->execute([$petitionId, $user['id']]);
            $sig = $st->fetch();
            $pdo->prepare('DELETE FROM signatures WHERE id = ?')->execute([$sig['id']]);
            respond(['message' => 'Signature removed.']);
        } else {
            require_open($petition);
            require_not_signed($petitionId, (int) $user['id']);
            try {
                $pdo->prepare('INSERT INTO signatures (petition_id, resident_id) VALUES (?, ?)')
                    ->execute([$petitionId, $user['id']]);
            } catch (PDOException $e) {
                if ($e->getCode() === '23000')
                    fail('You already signed this petition.', 409);
                throw $e;
            }
            $forwarded = forward_if_threshold_reached($petitionId);
            respond(['message' => 'Signed.', 'forwarded' => $forwarded], 201);
        }

    case 'DELETE':
        $petitionId = (int) ($_GET['petition_id'] ?? 0);
        $petition = get_petition($petitionId);

        $st = $pdo->prepare('SELECT * FROM signatures WHERE petition_id = ? AND resident_id = ?');
        $st->execute([$petitionId, $user['id']]);
        $signature = $st->fetch();
        if (!$signature)
            fail('You have no signature on this petition.', 404);

        require_can_remove($signature, $petition, $user);
        $pdo->prepare('DELETE FROM signatures WHERE id = ?')->execute([$signature['id']]);
        respond(['message' => 'Signature removed.']);

    default:
        fail('Method not allowed.', 405);
}