import { RollPrep,
         MakeDecision } from "../BaseMechanics/Roll.js";
import { recalc, 
         ShowHideDifficult,
         ShowHidePartial } from "../BaseMechanics/RollWindowChange.js";

export async function InitiativeRoll(ctx){

    ctx.SignificantRoll = true;
    ctx.fail = 100 - ctx.critFail - ctx.success - ctx.partial - ctx.critSuccess - ctx.difficult;
    
    let ShiftLabel = ctx.fail - 3;

    console.log(ctx.partial);
    const content = await renderTemplate(
        "./systems/unknownarmies2e/templates/initiativeroll-box.hbs",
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
            ShiftLabel,
            SkillVal: ctx.SkillVal
        }
    );

    return new Promise(resolve => {
        const buttons = CreateButtons(ctx, resolve);

        new Dialog({
            title: game.i18n.localize("UA.SkillRoll.title"),
            content: content,
            buttons: buttons,
            default: "ready",
            render: html => SetupDialog(html, ctx)
        }).render(true);
    });
}

function CreateButtons(ctx, resolve){
    return {
        ready: {
            label: "Ready",
            callback: html => handleInitiativeRollSubmit(html, ctx, resolve)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleInitiativeRollSubmit(html, ctx, resolve){
    
    let roll;
    if(html.find("#toggle-handroll").is(":checked")){
        ctx.handroll = Number(html.find('input[name="handrolly"]').val());
        roll = await new Roll(`${ctx.handroll}`).evaluate();
    }
    else if(html.find("#toggle-takeskillinitiative").is(":checked")){
        console.log(ctx.SkillVall);
        roll = await new Roll(`${ctx.SkillVal}`).evaluate();
    }
    else {
        roll = await new Roll("1d100").evaluate();
    }

    const passion = false;
    const ResultPrep = await RollPrep(roll.total, ctx, passion);
    let DiceVal = ResultPrep.DiceVal;
    let tens = ResultPrep.tens;
    let units = ResultPrep.units;
    roll = await new Roll(`${DiceVal}`).evaluate();

    const GreatCheck = true;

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

    let success = false;
    if (Result.decision <= 4) success = true;
        
    resolve ({
        roll:DiceVal,
        success: success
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

    ShowHidePartial(false, html);

    html.find('input[name="shifty"]').on("change", (ev) => {
        ctx.shift = Number(ev.currentTarget.value) || 0;
        recalc(html, ctx);
    });
}