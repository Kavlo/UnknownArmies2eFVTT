import { RollPrep,
         MakeDecision } from "../BaseMechanics/Roll.js";
import { HealActor,
         MeleeDamage,
         FireArmDamage,
         SelectTarget } from "../BaseMechanics/DamageControl.js";
import { recalc, 
         ShowHideDifficult } from "../BaseMechanics/RollWindowChange.js";
import { UASettings } from "../BaseMechanics/UASettings.js";

export async function HealRoll(ctx){

    ctx.MajorRoll = true;
    ctx.fail = 100 - ctx.critFail - ctx.success - ctx.partial - ctx.critSuccess - ctx.difficult;
    
    const targetToken = await SelectTarget();
    if (!targetToken) {
        return;
    }

    console.log("Цель:", targetToken.name);

    const InjuriItems = targetToken.actor.items.filter(item => item.type === "injury");
    
    let ShiftLabel = ctx.fail - 3;
    const content = await renderTemplate(
        "./systems/unknownarmies2e/templates/healroll-box.hbs",
        {
            handroll: ctx.handroll,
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
            InjuriItems,
            HomeBrewRules: UASettings.HomeBrewRule
        }
    );

    const buttons = CreateButtons(targetToken, ctx);

    new Dialog({
        title: game.i18n.localize("UA.SkillRoll.title"),
        content: content,
        buttons: buttons,
        default: "ready",
        render: html => SetupDialog(html, ctx)
    }).render(true);
}

function CreateButtons(targetToken, ctx){
    return {
        ready: {
            label: "Ready",
            callback: html => handleHealRollSubmit(html, targetToken, ctx)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleHealRollSubmit(html, targetToken, ctx){
    
    let roll;
    if(html.find("#toggle-handroll").is(":checked")){
        ctx.handroll = Number(html.find('input[name="handrolly"]').val());
        roll = await new Roll(`${ctx.handroll}`).evaluate();
    }
    else {
        roll = await new Roll("1d100").evaluate();
    }

    let DiceVal = roll.total;

    const passion = html.find("#toggle-passion").is(':checked');
    const ResultPrep = await RollPrep(DiceVal, ctx, passion);
    let tens = ResultPrep.tens;
    let units = ResultPrep.units; 

    const GreatCheck = html.find("#toggle-partial").is(":checked");

    const Result = MakeDecision(DiceVal, ResultPrep.doubledice, GreatCheck, ctx);

    const itemId = html.find('#HealInjurySelect').val();
    if((itemId == "") || (itemId == undefined)){
        ui.notifications.error(game.i18n.localize("UA.HealRollD.InjuryCheck"));
        console.log("Не найденный item: ", itemId);
        return
    } 
    const Item = targetToken.actor.items.get(itemId);
    console.log("Рассматриваемое ранение", Item);

    const HealDamage = HealCalc(html, tens, units, Result.decision);

    console.log("Вылеченный урон", HealDamage);

    if (HealDamage != 0) HealActor(targetToken.id, itemId, HealDamage);

    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
        flavor: `
            <div>
                <b>${ctx.item.name}</b><br>
                <b>Damage healed = ${HealDamage}</b><br>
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

    if (ctx.b1 == ctx.b2) html.find(".partial-bar").css("visibility", "hidden");

    html.find("#toggle-firstAid").on("change", (ev) => {
        if(ev.target.checked) {
            html.find("#toggle-firstAidQualified").prop("checked", false);
            html.find("#toggle-aidHospital").prop("checked", false);
            HealRePaint(html, 1);
        }
        else {
            html.find("#toggle-firstAid").prop("checked", true);
        }
    });

    html.find("#toggle-firstAidQualified").on("change", (ev) => {
        if(ev.target.checked) {
            html.find("#toggle-firstAid").prop("checked", false);
            html.find("#toggle-aidHospital").prop("checked", false);
            HealRePaint(html, 2);
        }
        else {
            html.find("#toggle-firstAidQualified").prop("checked", true);
        }
    });

    html.find("#toggle-aidHospital").on("change", (ev) => {
        if(ev.target.checked) {
            html.find("#toggle-firstAid").prop("checked", false);
            html.find("#toggle-firstAidQualified").prop("checked", false);
            HealRePaint(html, 3);
        }
        else {
            html.find("#toggle-aidHospital").prop("checked", true);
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

    html.find("#toggle-firstAidQualified").trigger("change");
}

function HealCalc(html, tens, units, decision){
    let HealDamage = 0;
    if (html.find("#toggle-firstAid").is(":checked") || html.find("#toggle-firstAidQualified").is(":checked")){
        if ((1 < decision) && (decision < 5)) HealDamage = MeleeDamage(tens, units);   
    }
    else if ((1 < decision) && (decision < 5)) HealDamage = FireArmDamage(tens, units, false, 0);
    console.log("Должно вылечится столько-то: ", HealDamage);
    return HealDamage;
}

function HealRePaint(html, HealCase){

    const options = html.find("#HealInjurySelect option");

    options.each((i, option) => {
        if (option.dataset.heaviness === "Minor") {
            option.disabled = false;
            option.style.backgroundColor = "#32CD32";
        }
        else if (option.dataset.heaviness === "Moderate") {
            option.disabled = false;
            option.style.backgroundColor = "#FFFF00";
        }
        else if (option.dataset.heaviness === "Significant") {
            option.disabled = false;
            option.style.backgroundColor = "#FF4500";
        }
    });

    switch (HealCase){
        case 1:
            options.each((i, option) => {
                if (option.dataset.heaviness !== "Minor") {
                    if (option.value !== ""){
                        option.disabled = true;
                        option.style.backgroundColor = "#000000";
                    }
                }
            });
            break;
        case 2:
            options.each((i, option) => {
                if (option.dataset.heaviness === "Significant") {
                    option.disabled = true;
                    option.style.backgroundColor = "#000000";
                }
            });
            break;
        case 3:
            break;
    }
}