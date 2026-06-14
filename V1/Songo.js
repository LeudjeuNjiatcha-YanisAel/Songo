export class Songo{
   
    // Définition de notre constructeur et initialisation de l'état du jeu
    constructor(){
        // Chaque joueur commence avec 7 cases contenant chacune 5 pions
        this.coteJoueur1 = [5,5,5,5,5,5,5]
        this.coteJoueur2 = [5,5,5,5,5,5,5]
        
        // Initialisation des scores à zéro
        this.pointJoueur1 = 0
        this.pointJoueur2 = 0

        // Sélection aléatoire du joueur qui commence (1 ou 2) avec 50% de chance
        this.tour = Math.random() < 0.5 ? 1 : 2
        
        // Variables pour gérer l'état de la partie
        this.gameOver = false
        this.winner = null
        
        // Mémorisation de la dernière case où une graine a été déposée (pour la capture)
        this.lastPion = -1
        this.lastSide = -1

        // Liste des indices des cases capturées lors du dernier tour
        this.caseCapter = []
    }
    // Methode qui va calculer le nombre total de pion
    nbPoints(idJ){
        // Operation ternaire
        const tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2
        let somme  = tab.reduce((elt,v) =>  elt + v,0)
        
        return somme
    }
    // Calcul les points d'un joueur
    pointJoueur(idJ){
        return idJ === 1 ? this.pointJoueur1 : this.pointJoueur2
    }
    // Verifie si tous les case d'un joueur egale zero
    estBloque(idJ){
        const tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2
        const result = tab.every(elt => elt === 0)
        return result
    }

    // Elle permet d'eviter qu'un joueur n'a plus de pion
    peutNourrir(idJ){
        const tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2;
        
        for(let i = 0; i < 7; i++){
            if(tab[i] > i){
                return true;
            }
        }
        return false;
    }

    // Distribuer les pions dans les case dans le sens horaire
    distribuerPions(idJ,choix){
        
        if (choix < 0 || choix > 6)
            return false
        let tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2
        if (tab[choix] === 0)
            return false

        const adversaire = idJ === 1 ? 2 : 1;
        if (this.estBloque(adversaire)) {
            if (tab[choix] <= choix) {
                if (this.peutNourrir(idJ)) {
                    return false;
                }
            }
        }

        let index = choix
        let id = idJ
        let pion = tab[choix]
        tab[choix] = 0

        const caseDepartSide = idJ;
        const caseDepartIndex = choix;
        
        this.cheminDistribution = [];

        while(pion > 0){
            index--

            if (index < 0) {
                id = id === 1 ? 2 : 1
                tab = id === 1 ? this.coteJoueur1 : this.coteJoueur2
                index = 6
            }

            if (id === caseDepartSide && index === caseDepartIndex) {
                continue;
            }

            tab[index]++
            pion--

            this.cheminDistribution.push({cote: id, index: index});

            this.lastPion = index
            this.lastSide = id
        }
        return true
    }

    // Elle permet de realiser la capture des pions tout en evitant la premiere
    capturePions(idJ){
        this.caseCapter = [];
        if (this.lastSide !== idJ) {
            let tabAdverse = this.lastSide === 1 ? this.coteJoueur1 : this.coteJoueur2;
            let currentIndex = this.lastPion;
            let capturedThisTurn = 0;
            // Verifie le dernier pions est inferieure a 6
            while (currentIndex <= 6) {
                if (currentIndex === 0) {
                    break;
                }
                if (tabAdverse[currentIndex] >= 2 && tabAdverse[currentIndex] <= 4) {
                    capturedThisTurn += tabAdverse[currentIndex];
                    this.caseCapter.push(currentIndex);
                    tabAdverse[currentIndex] = 0;
                    currentIndex++;
                } else {
                    break;
                }
            }
            // Retourne le nombre pion si capture
            if (capturedThisTurn > 0) {
                if (idJ === 1) this.pointJoueur1 += capturedThisTurn;
                else this.pointJoueur2 += capturedThisTurn;
            }
        }
    }

    // Elle permet de verifier si la partie doit continuer en verifiant le nombre de pion
    poursuiteJeu(){
        if(this.pointJoueur1 > 35)
            return 1
        if(this.pointJoueur2 > 35)
            return 2
        if(this.nbPoints(1) === 0 && this.nbPoints(2) === 0) {
            if(this.pointJoueur1 > this.pointJoueur2) 
                return 1;
            if(this.pointJoueur2 > this.pointJoueur1) 
                return 2;
            return -1;
        }
        return 0
    }

    executeTour(idJ,choix){
        if(this.gameOver)
            return {ok:false, message:'Partie terminee'}
        if(idJ !== this.tour)
            return {ok:false, message:`Ce n'est pas votre tour (tour du joueur ${this.tour})`}
        
        const valide = this.distribuerPions(idJ,choix)
        if(!valide)
            return {ok:false,message:'Coup invalide. (Case vide ou vous affamez votre adversaire)'}

        this.capturePions(idJ);
        
        const gagnant = this.poursuiteJeu()
        if(gagnant){
            this.gameOver = true
            this.winner = gagnant === -1 ? null : gagnant;
            const msg = gagnant === -1 ? "Match nul !" : `Joueur ${gagnant} gagne avec ${this.pointJoueur(gagnant)} points !`;
            return {ok:true, message: msg, winner: this.winner, chemin: this.cheminDistribution};
        }

        this.tour = this.tour === 1 ? 2 : 1
        
        if(this.estBloque(this.tour)){
            this.gameOver = true
            const perdant = this.tour
            this.winner = perdant === 1 ? 2 : 1
            return {ok:true,message:`Joueur ${perdant} est bloqué/affamé ! Joueur ${this.winner} gagne !`,winner:this.winner, chemin: this.cheminDistribution}
        }
           
        const nb = this.caseCapter.length
        const msg = nb > 0  ? `Joueur ${idJ} capture ${nb} case(s) ! Au tour du Joueur ${this.tour}.`: `Au tour du Joueur ${this.tour}.`;
        return { ok: true, message: msg, winner: null, chemin: this.cheminDistribution }
    }

    // Quant a elle permer de retourner l'etat de la partie
    toJSON(){
        return {
            coteJoueur1: [...this.coteJoueur1],
            coteJoueur2: [...this.coteJoueur2],
            pointJoueur1: this.pointJoueur1,
            pointJoueur2: this.pointJoueur2,
            tour: this.tour,
            gameOver: this.gameOver,
            winner: this.winner,
            capturedCells: [...this.caseCapter]
        }
    }
}
