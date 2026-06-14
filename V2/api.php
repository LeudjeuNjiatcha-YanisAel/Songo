<?php
error_reporting(0); // Désactive les erreurs PHP qui cassent le JSON (très fréquent sur serveur distant)
header('Content-Type: application/json');
$stateFile = 'state.json';

if (!file_exists($stateFile) || filesize($stateFile) === 0) {
    $initialState = [
        'coteJoueur1' => [5,5,5,5,5,5,5],
        'coteJoueur2' => [5,5,5,5,5,5,5],
        'pointJoueur1' => 0,
        'pointJoueur2' => 0,
        'tour' => rand(1, 2), // Tirage au sort du premier joueur (1 ou 2)
        'gameOver' => false,
        'winner' => null,
        'capturedCells' => []
    ];
    if (@file_put_contents($stateFile, json_encode($initialState), LOCK_EX) === false) {
        echo json_encode(['status' => 'error', 'message' => 'Erreur de permission sur le serveur distant (state.json n\'est pas modifiable).']);
        exit;
    }
}

$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($action === 'getState') {
    echo file_get_contents($stateFile);

} elseif ($action === 'updateState') {
    $newState = file_get_contents('php://input');
    if ($newState) {
        if (@file_put_contents($stateFile, $newState, LOCK_EX) === false) {
            echo json_encode(['status' => 'error', 'message' => 'Impossible d\'écrire dans state.json (problème de permissions serveur).']);
        } else {
            echo json_encode(['status' => 'success']);
        }
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Aucune donnée reçue']);
    }

} elseif ($action === 'reset') {
    $initialState = [
        'coteJoueur1' => [5,5,5,5,5,5,5],
        'coteJoueur2' => [5,5,5,5,5,5,5],
        'pointJoueur1' => 0,
        'pointJoueur2' => 0,
        'tour' => rand(1, 2), // Tirage au sort au redémarrage
        'gameOver' => false,
        'winner' => null,
        'capturedCells' => []
    ];
    if (@file_put_contents($stateFile, json_encode($initialState), LOCK_EX) === false) {
        echo json_encode(['status' => 'error', 'message' => 'Impossible de réinitialiser: permissions refusées sur state.json.']);
    } else {
        echo json_encode(['status' => 'success']);
    }

} else {
    echo json_encode(['status' => 'error', 'message' => 'Action invalide']);
}
?>
