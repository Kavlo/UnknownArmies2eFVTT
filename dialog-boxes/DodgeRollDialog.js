import { RollPrep,
         MakeDecision } from "../BaseMechanics/Roll.js";
import { recalc, 
         ShowHideDifficult,
         ShowHidePartial } from "../BaseMechanics/RollWindowChange.js";
import { manageEffects } from "../BaseMechanics/StatusEffects.js";
import { DefenseManager } from "../BaseMechanics/DefenseManager.js";

export async function DodgeRoll(ctx, DefenceInf){

    ctx.SignificantRoll = true;
    ctx.fail = 100 - ctx.critFail - ctx.success - ctx.partial - ctx.critSuccess - ctx.difficult;
    
    let ShiftLabel = ctx.fail - 3;

    console.log(ctx.partial);
    const content = await renderTemplate(
        "./systems/unknownarmies2e/templates/dodgeroll-box.hbs",
        {
            critSuccess: ctx.critSuccess,
            difficult: ctx.difficult,
            success: ctx.success,
            partial: ctx.partial,
            shift: ctx.shift,
            fail: ctx.fail,
            critFail: ctx.critFail,
            b1: ctx.b1,
            b2: ctx.b2,
            ShiftLabel
        }
    );

    const inCombat = !!game.combat && game.combat.combatants.some(c => c.actorId === ctx.actor.id);
    console.log("Проверка боя ", inCombat);

    return new Promise(resolve => {

        const buttons = CreateButtons(ctx, DefenceInf, resolve);

        new Dialog({
            title: game.i18n.localize("UA.SkillRoll.title"),
            content: content,
            buttons: buttons,
            default: "ready",
            render: html => SetupDialog(html, ctx, inCombat)
        }).render(true);
    });
}

function CreateButtons(ctx, DefenceInf, resolve){
    return {
        ready: {
            label: "Ready",
            callback: html => handleDodgeRollSubmit(html, ctx, DefenceInf, resolve)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleDodgeRollSubmit(html, ctx, DefenceInf, resolve){
    const Dodge = html.find("#toggle-dodge").is(":checked");
    if (Dodge == true) return;

    let roll;
    if(html.find("#toggle-handroll").is(":checked")){
        ctx.handroll = Number(html.find('input[name="handrolly"]').val());
        roll = await new Roll(`${ctx.handroll}`).evaluate();
    }
    else {
        roll = await new Roll("1d100").evaluate();
    }

    const passion = html.find("#toggle-passion").is(':checked');
    console.log(passion);
    const ResultPrep = await RollPrep(roll.total, ctx, passion);
    let DiceVal = ResultPrep.DiceVal;
    let tens = ResultPrep.tens;
    let units = ResultPrep.units;
    roll = await new Roll(`${DiceVal}`).evaluate();

    const GreatCheck = html.find("#toggle-major").is(":checked");

    const Result = MakeDecision(DiceVal, ResultPrep.doubledice, GreatCheck, ctx)

    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
        flavor: `
            <div>
                <b>${ctx.item.name}</b><br>
                ${DiceVal} → ${Result.resultType}
            </div>
        `,
        flags: {
            mysystem: {
                cssClass: Result.cssClass
            }
        }
    });

    //////////////////////////DefenseManager///////////////////////////
    if (DefenceInf.DodgeActive == true) {
        if (DefenceInf.GMtoGM == false) {
            DefenseManager.sendResult(DefenceInf.requestId,{
                success:true,
                roll:DiceVal,
                decision:Result.decision
            });
        }
        else resolve ({
            success:true,
            roll:DiceVal,
            decision:Result.decision
        });
    }
}

function SetupDialog(html, ctx, inCombat){
    
    html.on("keydown", "input", (ev) => {
        if (ev.key === "Enter") {
            ev.preventDefault();
            ev.stopPropagation();
            ev.stopImmediatePropagation();

            $(ev.currentTarget).trigger("change");
            ev.currentTarget.blur();

            return false;
        }
    });

    if (ctx.b1 == ctx.b2) html.find(".partial-bar").css("visibility", "hidden");

    html.find("#toggle-minor").on("change", (ev) => {
        if(ev.target.checked) {
            html.find("#toggle-significant").prop("checked", false);
            html.find("#toggle-major").prop("checked", false);
            ShowHidePartial(true, html);
            ctx.partial = ctx.ActorStat - ctx.item.system.value;
            recalc(html, ctx);
        }
        else {
            html.find("#toggle-minor").prop("checked", true);
        }
    });

    html.find("#toggle-significant").on("change", (ev) => {
        if(ev.target.checked) {
            html.find("#toggle-minor").prop("checked", false);
            html.find("#toggle-major").prop("checked", false);
            ShowHidePartial(true, html);
            ctx.partial = ctx.ActorStat - ctx.item.system.value;
            recalc(html, ctx);
        }
        else {
            html.find("#toggle-significant").prop("checked", true);
        }
    });

    html.find("#toggle-major").on("change", (ev) => {
        if(ev.target.checked) {
            console.log("Работает");
            html.find("#toggle-minor").prop("checked", false);
            html.find("#toggle-significant").prop("checked", false);
            ShowHidePartial(false, html);
            ctx.partial = 0;
            recalc(html, ctx);
        }
        else {
            html.find("#toggle-major").prop("checked", true);
        }
    });

    html.find('input[name="shifty"]').on("change", (ev) => {
        ctx.shift = Number(ev.currentTarget.value) || 0;
        recalc(html, ctx);
    });

    if (ctx.difficult != 0) ShowHideDifficult(true, html);
    html.find('input[name="difficulty"]').on("change", (ev) => {
        ctx.difficult = Number(ev.currentTarget.value) || 0;
        console.log("сработало");
        console.log(ctx.difficult);
        if(ctx.difficult != 0) ShowHideDifficult(true, html);
        else ShowHideDifficult(false, html);
        recalc(html, ctx);
    });

    html.find("#toggle-dodge").on("change", async (ev) => {
        const combatant = ctx.token.combatant;
        if (combatant?.actorId === ctx.actor.id) {
            await combatant.setFlag("unknownarmies2e", "battle.Dodge", ev.target.checked);
            await manageEffects(true, combatant.token, "dodge");
        }
        console.log(combatant);
    });

    if (inCombat == false) {
        html.find("#toggle-dodge").css("visibility", "hidden");
        html.find("#toggle-significant").prop("checked", true);
        html.find("#toggle-significant").trigger("change");
    }
    else {
        html.find("#toggle-major").prop("checked", true);
        html.find("#toggle-major").trigger("change");
        console.log("сработало");
    };
}