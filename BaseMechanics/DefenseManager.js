import { createRollContext } from "./Roll.js";
import { DodgeRoll } from "../dialog-boxes/DodgeRollDialog.js"

const pendingRequests = new Map();

export class DefenseManager {

    static initialize() {
        
        console.log("DefenseManager initialized");

        game.socket.on(
            "system.unknownarmies2e",
            this._onSocket.bind(this)
        );
    }

    static async request(targetToken, DiceVal) {
        
        const requestId = foundry.utils.randomID();
        const EnemyOwner = game.users.find(user =>
                                                user.active &&
                                                !user.isGM &&
                                                targetToken.actor.testUserPermission(user, "OWNER")
                                            );
        let EnemyOwnerId;
        if (EnemyOwner) {
            EnemyOwnerId = EnemyOwner.id;
        }
        const isGM = game.user.isGM;


        console.log("Отправляем запрос на атаку");
        console.log("Владелец: ", EnemyOwnerId);
        if ((isGM)&&(EnemyOwnerId === undefined)) {
            const user = game.users.find(u => u.active && u.isGM);

            return this._showDefenseDialog({
                requestId,
                userId:     user.id,
                tokenId:    targetToken.id,
                GMtoGM:     true,
                AtackRoll: DiceVal
            });
        }
        else {
            console.log("SOCKET CHANNEL =", "system.unknownarmies2e");
            console.log("CONNECTED =", game.socket.connected);

            game.socket.emit("system.unknownarmies2e",{
                type:"REQUEST_DEFENSE",
                requestId,
                tokenId: targetToken.id,
                AttackRoll: DiceVal
            });

            return new Promise(resolve=>{
                pendingRequests.set(requestId, resolve);
            });
        }
    }

    static requestChoose(token, user) {

        const requestId = foundry.utils.randomID();

		game.socket.emit("system.unknownarmies2e",{
			type:"CHOOSE_DIALOG",
			requestId,
			tokenId: token,
			userId: user
		});

		return new Promise(resolve=>{
            pendingRequests.set(requestId, resolve);
        });
    }

    static sendResult(requestId,result){

        game.socket.emit("system.unknownarmies2e",{

            type:"DEFENSE_RESULT",

            requestId,

            roll:result
        });

    }

    static resolve(requestId,result){

        const resolve=pendingRequests.get(requestId);

        if(!resolve) return;

        resolve(result);

        pendingRequests.delete(requestId);

    }

    static async _onSocket(data){

        switch(data.type){

            case "SHOW_DEFENSE":

                return this._showDefenseDialog(data);

            case "DEFENSE_RESULT":

                return this.resolve(
                    data.requestId,
                    data.roll,
                    data.decision
                );

            case "CHOOSE_RESULT":
            
                return this.resolve(
                        data.requestId,
                        data.value
                    );    

        }

    }

    static async _showDefenseDialog(data){

        if(game.user.id!==data.userId) return;

        const token = canvas.tokens.get(data.tokenId);
        if (!token) {
		    console.error("Token not found:", data.tokenId);
		    return;
	    }

        const actor = token.actor;
	    if (!actor) {
		    console.error("Actor not found:", data.tokenId, actor);
		    return;
	    }

        const item = actor.items.find(i => i.system.subtype === "Dodge");
        const ctx = createRollContext(token, actor, item, true);

        ctx.difficult = data.AtackRoll;

        const DefenceInf = {
            DodgeActive: true,
            requestId: data.requestId,
            GMtoGM: data.GMtoGM
        }

        console.log("Выдвигаем окно");
        console.log(ctx);
        return await DodgeRoll(ctx, DefenceInf);
    }
}