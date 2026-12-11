export const UA2Effects = {
    dodge: {
        name: "Dodge",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusDodge.png",
        statuses: ["ua2e-dodge"],
        changes: []
    },

    feint: {
        name: "Feint",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusFeint.png",
        statuses: ["ua2e-feint"],
        changes: []
    },

    underfeint: {
        name: "UnderFeint",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusUnderFeint.png",
        statuses: ["ua2e-underfeint"],
        changes: []
    },

    suppress: {
        name: "Suppress",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusSuppress.png",
        statuses: ["ua2e-suppress"],
        changes: []
    },

    suppressed: {
        name: "Suppressed",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusSuppressed.png",
        statuses: ["ua2e-suppressed"],
        changes: []
    },

    concentration: {
        name: "Concentration",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusConcentration.png",
        statuses: ["ua2e-concentration"],
        changes: []
    },

    cover: {
        name: "Cover",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusCover.png",
        statuses: ["ua2e-cover"],
        changes: []
    },

    driving: {
        name: "Driving",
        icon: "systems/unknownarmies2e/assets/StatusEffects/StatusDriving.png",
        statuses: ["ua2e-driving"],
        changes: []
    }
};

export async function manageEffects(ApplyEffect, token, effectId) {
    if (ApplyEffect === true) await applyEffect(token, effectId);
    else await removeEffect(token, effectId);
}

async function applyEffect(token, effectId) {
    console.log(token);
    console.log(token.actor);
    const effect = UA2Effects[effectId];
    if (!effect) return;

    const exists = token.actor.effects.some(e =>
        e.statuses.has(effect.statuses[0])
    );

    if (exists) return;

    await token.actor.createEmbeddedDocuments("ActiveEffect", [
        foundry.utils.deepClone(effect)
    ]);
}

async function removeEffect(token, effectId) {

    const effect = UA2Effects[effectId];
    if (!effect) return;

    const active = token.actor.effects.find(e =>
        e.statuses.has(effect.statuses[0])
    );

    if (active) {
        await active.delete();
    }
}

export function CollectEffects(token) {
    const combatant = token.combatant;
    if(combatant === null) {
        return null
    }
    else {
        const battleFlags = combatant.getFlag(game.system.id, "battle");
        const ActiveEffects = [];
        //if (battleFlags.Feint.UnderFeint == true) ActiveEffects.push({name: "Финт", value: "Дубли гарантированы"});
        if (battleFlags.Concentration.UnderConcentration == true) ActiveEffects.push({name: game.i18n.localize("UA.StatusEffects.Concentration"), value: battleFlags.Concentration.ConcPower, tokenId: battleFlags.Concentration.TokenId});
        if (battleFlags.Suppression.UnderSuppression == true) {
            for (let i = 0; i < battleFlags.Suppression.SuppressionData.length; i++){
                ActiveEffects.push({name: game.i18n.localize("UA.StatusEffects.Suppression"), value: battleFlags.Suppression.SuppressionData[i].value});
            }
        }
        if (battleFlags.Cover.UnderCover == true) ActiveEffects.push({name: game.i18n.localize("UA.StatusEffects.Cover"), value: battleFlags.Cover.CoverVal});

        return ActiveEffects
    }
}