import { RollPrep,
         MakeDecision } from "../BaseMechanics/Roll.js";
import { recalc, 
         ShowHideDifficult } from "../BaseMechanics/RollWindowChange.js";
import { DamageActor,
         MeleeDamage,
         FireArmDamage,
         SelectTarget,
         SeverityOfDamage } from "../BaseMechanics/DamageControl.js";

export async function CharacteristicRoll(ctx){

    ctx.fail = 100 - ctx.critFail - ctx.success - ctx.partial - ctx.critSuccess - ctx.difficult;
    
    let ShiftLabel = ctx.fail - 3;
    const content = await renderTemplate(
        "./systems/unknownarmies2e/templates/characteristicroll-box.hbs",
        {
            handroll: ctx.handroll,
            critSuccess: ctx.critSuccess,
            difficult: ctx.difficult,
            success: ctx.success,
            shift: ctx.shift,
            fail: ctx.fail,
            critFail: ctx.critFail,
            b1: ctx.b1,
            b2: ctx.b2,
            ShiftLabel
        }
    );

    const buttons = CreateButtons(ctx);

    new Dialog({
        title: game.i18n.localize("UA.CHRoll.title"),
        content: content,
        buttons: buttons,
        default: "ready",
        render: html => SetupDialog(html, ctx)
    }).render(true);
}

function CreateButtons(ctx){
    return {
        ready: {
            label: "Ready",
            callback: html => handleCharacteristicRollSubmit(html, ctx)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleCharacteristicRollSubmit(html, ctx){
    
    let roll;
    if(html.find("#toggle-handroll").is(":checked")){
        ctx.handroll = Number(html.find('input[name="handrolly"]').val());
        roll = await new Roll(`${ctx.handroll}`).evaluate();
    }
    else {
        roll = await new Roll("1d100").evaluate();
    }
    
    const passion = html.find("#toggle-passion").is(':checked');
    const ResultPrep = await RollPrep(roll.total, ctx, passion);
    let DiceVal = ResultPrep.DiceVal;
    let tens = ResultPrep.tens;
    let units = ResultPrep.units;
    roll = await new Roll(`${DiceVal}`).evaluate();

    const Result = MakeDecision(DiceVal, ResultPrep.doubledice, true, ctx)

    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
        flavor: `
            <div>
                <b>${ctx.item}</b><br>
                ${DiceVal} → ${Result.resultType}
            </div>
        `,
        flags: {
            mysystem: {
                cssClass: Result.cssClass
            }
        }
    });
}

function SetupDialog(html, ctx){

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

    html.find('input[name="shifty"]').on("change", (ev) => {
        ctx.shift = Number(ev.currentTarget.value) || 0;
        recalc(html, ctx);
    });

    html.find('input[name="difficulty"]').on("change", (ev) => {
        ctx.difficult = Number(ev.currentTarget.value) || 0;
        console.log("сработало");
        console.log(ctx.difficult);
        if(ctx.difficult != 0) ShowHideDifficult(true, html);
        else ShowHideDifficult(false, html);
        recalc(html, ctx);
    });
}