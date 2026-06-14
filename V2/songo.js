class Songo {
    // Constructeur : initialise l'état par défaut de la partie
    constructor(){
        // Représentation des 7 cases par joueur (5 graines par case)
        this.coteJoueur1 = [5,5,5,5,5,5,5];
        this.coteJoueur2 = [5,5,5,5,5,5,5];
        
        // Score des joueurs
        this.pointJoueur1 = 0;
        this.pointJoueur2 = 0;

        // Tirage au sort du joueur qui commence (1 ou 2)
        this.tour = Math.random() < 0.5 ? 1 : 2;
        
        // Statut de fin de jeu
        this.gameOver = false;
        this.winner = null;

        // Historique du dernier dépôt (utile pour évaluer les captures)
        this.lastPion = -1;
        this.lastSide = -1;

        // Historique des trous capturés ce tour-ci
        this.caseCapter = [];
    }

    nbPoints(idJ){
        const tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2;
        return tab.reduce((elt,v) =>  elt + v,0);
    }

    pointJoueur(idJ){
        return idJ === 1 ? this.pointJoueur1 : this.pointJoueur2;
    }
    
    estBloque(idJ){
        const tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2;
        return tab.every(elt => elt === 0);
    }

    peutNourrir(idJ){
        const tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2;
        for(let i = 0; i < 7; i++){
            if(tab[i] > i){
                return true;
            }
        }
        return false;
    }
    
    distribuerPions(idJ,choix){
        if (choix < 0 || choix > 6) return false;
        let tab = idJ === 1 ? this.coteJoueur1 : this.coteJoueur2;
        if (tab[choix] === 0) return false;

        const adversaire = idJ === 1 ? 2 : 1;
        if (this.estBloque(adversaire)) {
            if (tab[choix] <= choix) {
                if (this.peutNourrir(idJ)) {
                    return false;
                }
            }
        }

        let index = choix;
        let id = idJ;
        let pion = tab[choix];
        tab[choix] = 0;

        const caseDepartSide = idJ;
        const caseDepartIndex = choix;
        
        this.cheminDistribution = [];

        while(pion > 0){
            index--;

            if (index < 0) {
                id = id === 1 ? 2 : 1;
                tab = id === 1 ? this.coteJoueur1 : this.coteJoueur2;
                index = 6;
            }

            if (id === caseDepartSide && index === caseDepartIndex) {
                continue;
            }

            tab[index]++;
            pion--;

            this.cheminDistribution.push({cote: id, index: index});

            this.lastPion = index;
            this.lastSide = id;
        }
        return true;
    }

    capturePions(idJ){
        this.caseCapter = [];
        if (this.lastSide !== idJ) {
            let tabAdverse = this.lastSide === 1 ? this.coteJoueur1 : this.coteJoueur2;
            let currentIndex = this.lastPion;
            let capturedThisTurn = 0;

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

            if (capturedThisTurn > 0) {
                if (idJ === 1) this.pointJoueur1 += capturedThisTurn;
                else this.pointJoueur2 += capturedThisTurn;
            }
        }
    }

    poursuiteJeu(){
        if(this.pointJoueur1 > 35) return 1;
        if(this.pointJoueur2 > 35) return 2;
        
        if(this.nbPoints(1) === 0 && this.nbPoints(2) === 0) {
            if(this.pointJoueur1 > this.pointJoueur2) return 1;
            if(this.pointJoueur2 > this.pointJoueur1) return 2;
            return -1; 
        }
        return 0;
    }

    executeTour(idJ,choix){
        if(this.gameOver) return {ok:false, message:'Partie terminee'};
        if(idJ !== this.tour) return {ok:false, message:`Ce n'est pas votre tour (tour du joueur ${this.tour})`};
            
        const valide = this.distribuerPions(idJ,choix);
        if(!valide) return {ok:false,message:'Coup invalide. (Case vide ou vous affamez votre adversaire)'};

        this.capturePions(idJ);
        
        const gagnant = this.poursuiteJeu();
        if(gagnant){
            this.gameOver = true;
            this.winner = gagnant === -1 ? null : gagnant;
            const msg = gagnant === -1 ? "Match nul !" : `Joueur ${gagnant} gagne avec ${this.pointJoueur(gagnant)} points !`;
            return {ok:true, message: msg, winner: this.winner, chemin: this.cheminDistribution};
        }

        this.tour = this.tour === 1 ? 2 : 1;
        
        if(this.estBloque(this.tour)){
            this.gameOver = true;
            const perdant = this.tour;
            this.winner = perdant === 1 ? 2 : 1;
            return {ok:true,message:`Joueur ${perdant} est bloqué/affamé ! Joueur ${this.winner} gagne !`,winner:this.winner, chemin: this.cheminDistribution};
        }
           
        const nb = this.caseCapter.length;
        const msg = nb > 0  ? `Joueur ${idJ} capture ${nb} case(s) ! Au tour du Joueur ${this.tour}.`: `Au tour du Joueur ${this.tour}.`;
        return { ok: true, message: msg, winner: null, chemin: this.cheminDistribution };
    }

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
        };
    }
}

module.exports = Songo;
