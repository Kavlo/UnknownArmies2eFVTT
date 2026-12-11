import { ObsessionBoxDialog } from "../dialog-boxes/ObsessionDialog.js";

export function createRollContext(token, actor, item, skill) {
    
    if (skill == true) {
        const SkillSubType = item.system.subtype;
        const SkillType = item.system.characteristics;
        let ActorStat = actor.system.MainCharacteristics?.[SkillType] ?? 0;

        return {
            Skill: true,
            SkillType,
            SkillSubType,

            actor,
            token,
            item,

            handroll: 0,

            critSuccess: 1,
            critFail: 1,

            difficult: 0,
            partial: ActorStat - item.system.value,
            shift: 0,

            success: item.system.value - 1,
            fail: 0,

            b1: item.system.value,
            b2: ActorStat,

            Buffs: 0,
            deBuffs: 0,

            ActorStat,
            SkillVal: item.system.value,

            WindowEffects: []
        };
    }
    else {
        return {
            Skill: false,

            actor,
            token,
            item,

            handroll: 0,

            critSuccess: 1,
            critFail: 1,

            difficult: 0,
            partial: 0,
            shift: 0,

            success: actor.system.MainCharacteristics?.[item] - 1,
            fail: 0,

            b1: actor.system.MainCharacteristics?.[item],
            b2: actor.system.MainCharacteristics?.[item],

            Buffs: 0,
            deBuffs: 0,

            WindowEffects: []
        };
    }
}

export async function RollPrep(DiceVal, ctx, passion){

    let tens;
    let units;


    let Obsession = false;
    const Permition = ctx?.item?.system?.obsession;
    if (Permition) {
        Obsession = ctx.item.system.obsession;
    }

    if(((Obsession == true) && (DiceVal != 100) && (DiceVal != 1)) || (passion == true)){
        const result = await ObsessionBoxDialog(DiceVal);
        DiceVal = result.value;
        tens = result.tens;
        units = result.units;
    }
    else{
        tens = Math.floor(DiceVal / 10);
        units = DiceVal % 10;
    }

    //Check for double dice
    let doubledice = 0;
    if (units == tens) doubledice = 1;

    return{
        DiceVal: DiceVal,
        tens: tens,
        units: units,
        doubledice: doubledice
    }
}

export function MakeDecision(DiceVal, doubledice, GreatCheck, ctx) {
    
    let decision = 0;
    let resultType = "";
    let cssClass = "";

    let WindowDifficult = 0;
    for (let i = 0; i < ctx.WindowEffects.length; i++) {
        WindowDifficult = Number(WindowDifficult) + Number(ctx.WindowEffects[i].difficult);
    }

    let SumDifficult = ctx.difficult + WindowDifficult;

    switch (DiceVal){
        case 1:
            decision = 1;
            break;
        case 100:
            decision = 7;
            break;
        default:
            if ((DiceVal <= ctx.b1) && (DiceVal > SumDifficult)) decision = 3 - doubledice;
            else if ((ctx.b1 < DiceVal) && (DiceVal <= ctx.b2) && (ctx.b1 != ctx.b2) && (GreatCheck == false)) decision = 4 - doubledice;
            else  decision = 5 + doubledice;
            break;
    }

    switch (decision){
        case 1:
            resultType = game.i18n.localize("UA.Rolljs.Crit");
            cssClass = "crit-absolute-success";
            break;
        case 2:
            resultType = game.i18n.localize("UA.Rolljs.DSuccess");
            cssClass = "double-success";
            break;
        case 3:
            resultType = game.i18n.localize("UA.Rolljs.Success");
            cssClass = "success";
            break;
        case 4:
            resultType = game.i18n.localize("UA.Rolljs.Partial");
            cssClass = "partial";
            break;
        case 5:
            resultType = game.i18n.localize("UA.Rolljs.Fail");
            cssClass = "fail";
            break;
        case 6:
            resultType = game.i18n.localize("UA.Rolljs.DFail");
            cssClass = "double-fail";
            break;
        case 7:
            resultType = game.i18n.localize("UA.Rolljs.CritFail");
            cssClass = "crit-absolute-fail";
            break;
    }

    return {
        decision: decision,
        resultType: resultType,
        cssClass: cssClass
    }
}