import { createRollContext } from "../BaseMechanics/Roll.js";
import { CharacteristicRoll } from "./CharacteristicRollDialog.js"
import { FightRoll } from "./FightRollDialog.js"
import { DodgeRoll } from "./DodgeRollDialog.js"
import { HealRoll } from "./HealRollDialog.js"
import { OrdinaryRoll } from "./RegularRollDialog.js"

export async function SomethingRoll(token, actor, item, notskill) {
    if (notskill == true){
        const ctx = createRollContext(token, actor, item, false);
        CharacteristicRoll(ctx);
    }
    else{
        const ctx = createRollContext(token, actor, item, true);
        if (ctx.SkillSubType == "Fight"){
            FightRoll(ctx);
        } else if (ctx.SkillSubType == "Dodge") {
            const DefenceInf = {
                DodgeActive: false,
                requestId: ""
            }
            DodgeRoll(ctx, DefenceInf);
        } else if (ctx.SkillSubType == "Heal") {
            HealRoll(ctx);
        } else if ((ctx.SkillSubType == "Other")||(ctx.SkillSubType == "Athletic")){
            OrdinaryRoll(ctx);
        }
    }
}
