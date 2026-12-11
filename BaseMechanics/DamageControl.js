import { UASettings } from "./UASettings.js";

export async function HealActor(TokenId, ItemId, HealDamage){
    
    if (game.user.isGM) {
        return await ApplyHealDamage(TokenId, ItemId, HealDamage);
    }
    
    console.log("EMITTING HEALING");
    game.socket.emit(
        "system.unknownarmies2e",{
            type: "HEAL",
            tokenId: TokenId,
            ItemId: ItemId,
            healdamage: HealDamage
        }
    );
}

export async function DamageActor(TokenId, Damage, Part, Heaviness, InjuryStr){
	
    if (game.user.isGM) {
        return await ApplyDamage(TokenId, Damage, Part, Heaviness, InjuryStr);
    }
    
    console.log("EMITTING DAMAGE");
    game.socket.emit(
        "system.unknownarmies2e",{
            type: "APPLY_DAMAGE",
            tokenId: TokenId,
            damage: Damage,
            part: Part,
            heaviness: Heaviness
        }
    );
}

export async function ApplyHealDamage(TokenId, ItemId, HealDamage){
    
    const Token = canvas.tokens.get(TokenId);
    if (!Token) {
		console.error("Token not found:", TokenId);
		return;
	}

    const actor = Token.actor;
	if (!actor) {
		console.error("Actor not found:", TokenId, actor);
		return;
	}

	const item = actor.items.get(ItemId);
	if (!item) {
		console.error("Item not found:", ItemId);
		return;
	}

    let Healed = false;
    let InjuryHPloss = 0;
	if((item.system.hploss - HealDamage) <= 0) {
        Healed = true;
        InjuryHPloss = item.system.hploss;
        await item.delete();
    }
	else {
		await item.update({
			"system.hploss":
				item.system.hploss - HealDamage
		});
	}

    if (Healed == true){
        await actor.update({
		    "system.hp":
			    actor.system.hp + InjuryHPloss - 1
	    });
    }
    else {
        await actor.update({
		    "system.hp":
			    actor.system.hp + HealDamage
	    });
    }
    
    const HPperc = actor.getFlag("unknownarmies2e", "HPpercent");
    if (HPperc == null){
        await actor.setFlag("unknownarmies2e", "HPpercent", 0);
    }
    await HPratio(actor);
}

async function ApplyDamage(TokenId, Damage, Part, Heaviness, InjuryStr){
    
    const Token = canvas.tokens.get(TokenId);
    if (!Token) {
		console.error("Token not found:", TokenId);
		return;
	}

    const actor = Token.actor;
	if (!actor) {
		console.error("Actor not found:", TokenId, actor);
		return;
	}

    await actor.update({
        "system.hp":
            actor.system.hp - Damage
    });

    let Injury = "";
    if (InjuryStr == "") Injury = game.i18n.localize("UA.DamageControl.InjuryInf");
    else Injury = InjuryStr;

    await actor.createEmbeddedDocuments(
        "Item",
        [{
            name: Injury,
            type: "injury",
            system: {
                bodypart: Part,
                heaviness: Heaviness,
                hploss: Damage
            }
        }]
    );

    if (actor.system.hp <= 0) {
        const combatant = game.combat.getCombatantByToken(TokenId);
		await combatant.update({
            defeated: true
        });
	};

    const HPperc = actor.getFlag("unknownarmies2e", "HPpercent");
    if (HPperc == null){
        await actor.setFlag("unknownarmies2e", "HPpercent", 0);
    }

    await HPratio(actor);
}

export function MeleeDamage(tens, units) {
    const Damage = tens + units;
    return Damage;
}

export function FireArmDamage(tens, units, GunLimit, GunDamage){
    let Damage = 10*tens + units;
    if ((GunLimit)&&(Damage > GunDamage)) Damage = GunDamage;
    return Damage;
}

export function SeverityOfDamage(hp, Damage) {
    let Heaviness = "";

    if (Damage <= (hp/10)) Heaviness = "Minor";
    else if (UASettings.HomeBrewRule) {
        if (((hp/10) < Damage)&&(Damage <= (hp/3))) Heaviness = "Moderate";
        else Heaviness = "Significant";
        return Heaviness;
    }
    else Heaviness = "Significant";
}

export async function HPratio(actor) {
    const maxHP = actor.system.maxhp
    const currentHP = actor.system.hp
    let Ratio = Math.floor(100 * currentHP/maxHP);
    await actor.update({"flags.unknownarmies2e.HPpercent": Ratio});
    
    if (Ratio > UASettings.FirstWoundPenalty) {
        await actor.update({
            "flags.unknownarmies2e.healthy": true,
            "flags.unknownarmies2e.wounded": false,
            "flags.unknownarmies2e.needAmbulance": false
        });
    }
    else if ((Ratio > UASettings.SecondWoundPenalty) && (Ratio <= UASettings.FirstWoundPenalty)) {
        await actor.update({
            "flags.unknownarmies2e.healthy": false,
            "flags.unknownarmies2e.wounded": true,
            "flags.unknownarmies2e.needAmbulance": false
        });
    }
    else if (Ratio <= UASettings.SecondWoundPenalty) {
        await actor.update({
            "flags.unknownarmies2e.healthy": false,
            "flags.unknownarmies2e.wounded": false,
            "flags.unknownarmies2e.needAmbulance": true
        });
    }
}

export async function SelectTarget(){
    // если уже ждём target — отменяем
    if (game.mySystem?.pendingTarget) {

        Hooks.off(
            "targetToken",
            game.mySystem.pendingTarget.hookId
        );

        game.mySystem.pendingTarget.resolve(null);

        game.mySystem.pendingTarget = null;
    }

    ui.notifications.info(game.i18n.localize("UA.DamageControl.ChooseTarget"));

    return await new Promise((resolve) => {

        const hookId = Hooks.on(
            "targetToken",
            (user, token, targeted) => {

                // только текущий игрок
                if (user !== game.user) return;

                // только установка target
                if (!targeted) return;

                // cleanup
                Hooks.off("targetToken", hookId);

                game.mySystem.pendingTarget = null;

                resolve(token);
            }
        );

        game.mySystem ??= {};

        game.mySystem.pendingTarget = {
            hookId,
            resolve
        };
    });
}