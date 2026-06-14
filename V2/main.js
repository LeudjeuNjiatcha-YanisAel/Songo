const SongoGame = module.exports;


let partie = new SongoGame();

// Definition de ma variable son
const sonGraine = new Audio('./Nollypiano.mp3')
sonGraine.volume = 0.6

let myPlayerId = null;
let pollInterval = null;
let lastStateJson = null;
let isAnimating = false;


const rangeJ1 = document.getElementById('rangeJ1');
const rangeJ2 = document.getElementById('rangeJ2');
const msgDiv = document.getElementById('message');
const scoreJoueur1 = document.getElementById('pts1');
const scoreJoueur2 = document.getElementById('pts2');
const reserveJoueur1 = document.getElementById('total1');
const reserveJoueur2 = document.getElementById('total2');
const card1 = document.getElementById('card1');
const card2 = document.getElementById('card2');
const overlay = document.getElementById('overlay');
const plateau = document.getElementById('plateau');
const roleDisplay = document.getElementById('role-display');

// Permet d'enregister les joueurs
function setPlayer(id) {
    myPlayerId = id;
    document.getElementById('player-selection').style.display = 'none';
    document.getElementById('game-area').style.display = 'flex';
    
    roleDisplay.innerText = `Multijoueur · Vous êtes le Joueur ${id}`;

    // Controle de flux pour verifier l'id du joueur en question
    if (id === 1) {
        document.getElementById('label-j1').innerText = "Mon côté ";
        document.getElementById('label-j2').innerText = "Adversaire";
    } else {
        document.getElementById('label-j1').innerText = "Adversaire";
        document.getElementById('label-j2').innerText = "Mon côté ";
    }

    pollInterval = setInterval(fetchGameState, 1000);
    fetchGameState();
}

// Partie implementant Ajax
function fetchGameState() {
    // Animation de distribution des graines
    if (isAnimating) return;

    // Lance une requete http get vers mon script api.php
    fetch('api.php?action=getState&t=' + Date.now())

        // Recupere la reponse 
        .then(response => response.text())
        .then(text => { 
            if (!text || text.trim() === '') return;
            try {
                const data = JSON.parse(text);
                if (data.status === 'error') {
                    document.getElementById('message').textContent = "Serveur distant: " + data.message;
                    return;
                }
                // Convertion a nouveau objet texte
                const newJson = JSON.stringify(data);
            if (lastStateJson !== newJson) {
                const wasNull = (lastStateJson === null);
                lastStateJson = newJson;
                
                if (!wasNull && data.lastMove && data.tour !== partie.tour && !isAnimating) {
                    // Recupere les coup joue par l'adversaire
                    const move = data.lastMove;
                    // le tour change sur le serveur
                    // Recuperation des coordonnee du coup
                    const resultat = partie.executeTour(move.cote, move.index);
                    if (resultat.ok) {
                        let rangeeCible = move.cote === 1 ? rangeJ1 : rangeJ2;
                        let enfantIndex = move.cote === 1 ? (6 - move.index) : move.index;
                        let caseDepart = rangeeCible.children[enfantIndex];
                        if (caseDepart) {
                            caseDepart.querySelector('.pions').textContent = "0";
                            caseDepart.classList.add('vide');
                        }
                        
                        isAnimating = true;
                        // Celle ci conserne l'animation
                        msgDiv.innerHTML = "Distribution de l'adversaire...";
                        plateau.classList.remove('waiting-j1', 'waiting-j2');
                        
                        animerDistribution(resultat, () => {
                            syncState(data);
                            isAnimating = false;
                        });
                        return;
                    }
                }
                
                syncState(data);
            }

            } catch (e) {
                console.error("Erreur de parsing JSON (Ignorée):", e);
            }
        })
        .catch(error => console.error("Erreur de connexion:", error));
}


// Fonction permettant de synchroniser les donnees de la partie
function syncState(data) {
    partie.coteJoueur1 = data.coteJoueur1;
    partie.coteJoueur2 = data.coteJoueur2;
    partie.pointJoueur1 = data.pointJoueur1;
    partie.pointJoueur2 = data.pointJoueur2;
    partie.tour = data.tour;
    partie.gameOver = data.gameOver;
    partie.winner = data.winner;
    partie.caseCapter = data.capturedCells || [];
    partie.lastMove = data.lastMove;
    rafraichirPlateau();
}

// Celle-ci est appeler lorsque on clique sur une case vide
function saveGameState() {
    const gameState = partie.toJSON();
    gameState.lastMove = partie.lastMove || null;
    lastStateJson = JSON.stringify(gameState);
    
    fetch('api.php?action=updateState', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: lastStateJson
    })
    .then(response => response.json())
    .then(data => {
        if(data.status !== 'success') {
            console.error("Erreur lors de la sauvegarde");
        }
    });
}

function resetGame() {
    fetch('api.php?action=reset&t=' + Date.now())
        .then(() => {
            overlay.classList.remove('visible');
            fetchGameState();
        });
}

function rafraichirPlateau() {
    const situationPartie = partie.toJSON();

    scoreJoueur1.innerHTML = `${situationPartie.pointJoueur1} <span class="pts-label">pts</span>`;
    scoreJoueur2.innerHTML = `${situationPartie.pointJoueur2} <span class="pts-label">pts</span>`;
    reserveJoueur1.textContent = `${partie.nbPoints(1)} pions`;
    reserveJoueur2.textContent = `${partie.nbPoints(2)} pions`;

    card1.classList.toggle('actif', situationPartie.tour === 1 && !situationPartie.gameOver);
    card2.classList.toggle('actif', situationPartie.tour === 2 && !situationPartie.gameOver);

    plateau.className = situationPartie.tour === 1 ? 'tour-j1' : 'tour-j2';

    rangeJ1.innerHTML = '';
    rangeJ2.innerHTML = '';


    situationPartie.coteJoueur1.forEach((nombrePions, i) => 
        rangeJ1.insertBefore(creationTableau(nombrePions, i, 1, situationPartie), rangeJ1.firstChild));

    situationPartie.coteJoueur2.forEach((nombrePions, i) => 
        rangeJ2.appendChild(creationTableau(nombrePions, i, 2, situationPartie)));

    if (situationPartie.gameOver) {
        afficherVictoire({ winner: situationPartie.winner, message: "La partie est terminée." });
        plateau.classList.remove('waiting-j1', 'waiting-j2');
    } else {
        overlay.classList.remove('visible');
        if (situationPartie.tour === myPlayerId) {
            msgDiv.textContent = `C'est à votre tour, Joueur ${myPlayerId}. Choisissez une case.`;
            plateau.classList.remove('waiting-j1', 'waiting-j2');
        } else {
            msgDiv.textContent = `En attente du Joueur ${situationPartie.tour}...`;
            plateau.classList.remove('waiting-j1', 'waiting-j2');
            plateau.classList.add(situationPartie.tour === 1 ? 'waiting-j1' : 'waiting-j2');
        }
    }
}

// Celle cree le tableau
function creationTableau(nombrePions, index, cote, situationPartie) {
    // Creation de l'element div
    const fosse = document.createElement('div');
    fosse.className = 'case';

    if (nombrePions === 0)
        fosse.classList.add('vide');

    const compteur = document.createElement('span');
    compteur.className = 'pions';
    compteur.textContent = nombrePions;

    const spanId = document.createElement('span');
    spanId.className = 'idx';
    spanId.textContent = index + 1;

    fosse.appendChild(compteur);
    fosse.appendChild(spanId);


    const estCapturee = situationPartie.capturedCells.includes(index) && cote === situationPartie.tour;
    if (estCapturee) {
        fosse.classList.add('capture');
        fosse.addEventListener('animationend', () => fosse.classList.remove('capture'));
    }

    const estJouable = !situationPartie.gameOver && situationPartie.tour === cote && nombrePions > 0;
    const isMine = myPlayerId === cote;

    if (estJouable && isMine) {
        fosse.classList.add('jouable', 'mine');
        fosse.addEventListener('click', () => {
            if (partie.tour !== myPlayerId) {
                msgDiv.textContent = "Ce n'est pas votre tour !";
                return;
            }

            fosse.classList.add('selected');
            
            const resultat = partie.executeTour(cote, index);
            if (!resultat.ok) {
                msgDiv.textContent = resultat.message;
                fosse.classList.remove('selected');
                return;
            }
            

            partie.lastMove = { cote: cote, index: index };
            saveGameState(); 


            isAnimating = true;
            plateau.style.pointerEvents = 'none';
            msgDiv.innerHTML = "Distribution en cours...";
            
            compteur.textContent = "0";
            fosse.classList.add('vide');
            
            animerDistribution(resultat, () => {
                plateau.style.pointerEvents = 'auto';
                rafraichirPlateau();
                msgDiv.innerHTML = resultat.message;
                isAnimating = false;
            });
        });
    }
    return fosse;
}

function animerDistribution(resultat, onComplete) {
    let delay = 0;
    const vitesse = 350;
    
    if (resultat.chemin && resultat.chemin.length > 0) {
        resultat.chemin.forEach((etape, i) => {
            setTimeout(() => {
                let rangeeCourante = etape.cote === 1 ? rangeJ1 : rangeJ2;
                let enfantIndex = etape.cote === 1 ? (6 - etape.index) : etape.index;
                let caseCible = rangeeCourante.children[enfantIndex];
                
                if (caseCible) {
                    // Réinitialise le temps de lecture à 0 pour permettre au son de rejouer
                    // même si le son précédent n'était pas complètement terminé.
                    sonGraine.currentTime = 0;
                    
                    // Lance la lecture du son. On utilise .catch pour éviter que le navigateur
                    // ne lève une erreur bloquante si l'audio ne peut pas être joué (ex: règles de l'autoplay).
                    sonGraine.play().catch(e => console.error("Erreur audio:", e));
                    
                    let spanCompteur = caseCible.querySelector('.pions');
                    spanCompteur.textContent = parseInt(spanCompteur.textContent) + 1;
                    caseCible.classList.remove('vide');
                    caseCible.classList.add('distribue');
                    setTimeout(() => caseCible.classList.remove('distribue'), 300);
                }
                
                // Vérifie si on est à la toute dernière étape (dernière graine) du chemin de distribution
                if (i === resultat.chemin.length - 1) {
                    setTimeout(() => {
                        // Coupe explicitement le son à la fin de la distribution 
                        // pour éviter qu'un son long ne continue de jouer en boucle ou en arrière-plan
                        sonGraine.pause();
                        // Remet le curseur audio au début pour être prêt pour le prochain tour
                        sonGraine.currentTime = 0;
                        
                        // Déclenche la suite de la logique du jeu (rafraîchissement, changement de tour)
                        onComplete();
                    }, 400);
                }
            }, delay);
            delay += vitesse;
        });
    } else {
        onComplete();
    }
}

function afficherVictoire(resultat) {
    if (resultat.winner) {
        document.getElementById('overlay-titre').textContent = `Joueur ${resultat.winner} gagne !`;
    } else {
        document.getElementById('overlay-titre').textContent = `Match Nul !`;
    }
    document.getElementById('overlay-msg').textContent = resultat.message;
    overlay.classList.add('visible');
}
