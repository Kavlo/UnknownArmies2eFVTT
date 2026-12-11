import { RollPrep,
         MakeDecision } from "../BaseMechanics/Roll.js";
import { recalc, 
         ShowHideDifficult } from "../BaseMechanics/RollWindowChange.js";
import { DamageActor,
         MeleeDamage,
         FireArmDamage,
         SelectTarget,
         SeverityOfDamage } from "../BaseMechanics/DamageControl.js";
import { manageEffects, 
         CollectEffects } from "../BaseMechanics/StatusEffects.js";
import { DefenseManager } from "../BaseMechanics/DefenseManager.js";
import { ChooseDialog } from "./ChooseDialog.js";
import { ShotGunMagazinesCreate,
		 UpdateMagazine,
		 UpdateShotgunMag } from "../BaseMechanics/WeaponInteractions.js";

export async function FightRoll(ctx){

    const targetToken = await SelectTarget();
    if (!targetToken) return;

    console.log("Цель:", targetToken.name);

    //Перебор чужих эффектов и суммирование бафов и дебафов
    const MyActiveEffects = CollectEffects(ctx.token);
    const EnemyActiveEffects = CollectEffects(targetToken);
    if ((MyActiveEffects === null) || (EnemyActiveEffects === null)) {
        game.user.updateTokenTargets([]);
        ui.notifications.error(game.i18n.localize("UA.FightRollD.FightCheck"));
        return
    }

    console.log("Перебор эффектов", MyActiveEffects, EnemyActiveEffects)

    for (let i = 0; i < MyActiveEffects.length; i++){
        if(MyActiveEffects[i].name == game.i18n.localize("UA.StatusEffects.Suppression")) ctx.deBuffs = Number(ctx.deBuffs) + Number(MyActiveEffects[i].value);
        if(MyActiveEffects[i].name == game.i18n.localize("UA.StatusEffects.Concentration")) { 
            if(MyActiveEffects[i].tokenId == targetToken.id) ctx.Buffs = Number(ctx.Buffs) + Number(MyActiveEffects[i].value);
            else MyActiveEffects[i] = [];
        }
    }

    for (let i = 0; i < EnemyActiveEffects.length; i++){
        if(EnemyActiveEffects[i].name == game.i18n.localize("UA.StatusEffects.Concentration")) ctx.Buffs = Number(ctx.Buffs) + Number(EnemyActiveEffects[i].value);
        if(EnemyActiveEffects[i].name == game.i18n.localize("UA.StatusEffects.Cover")) ctx.deBuffs = Number(ctx.deBuffs) + Number(EnemyActiveEffects[i].value);
    }

    console.log("Баффы и дебаффы", ctx.deBuffs, ctx.Buffs)

    ctx.partial = 0;
    ctx.b2 = ctx.b1;
    ctx.fail = 100 - ctx.critFail - ctx.success - ctx.partial - ctx.critSuccess - ctx.difficult;
    
    let ShiftLabel = ctx.fail - 3;
    

    const content = await renderTemplate(
        "./systems/unknownarmies2e/templates/fightroll-box.hbs",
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
            SupBullets: 0,
            ShiftLabel,
            MyActiveEffects,
            EnemyActiveEffects
        }
    );

    const buttons = CreateButtons(targetToken, ctx);

    const dialog = new Dialog({
        title: game.i18n.localize("UA.SkillRoll.title"),
        content: content,
        buttons: buttons,
        classes: ["FightDialog"],
        default: "ready",
        render: html => SetupDialog(html, ctx, targetToken)
    })

    Hooks.once("renderDialog", app => {
        if (app === dialog) {
            app.setPosition({
                width: 550
            });
        }
    });
    
    dialog.render(true);
}

function CreateButtons(targetToken, ctx){
    return {
        ready: {
            label: "Ready",
            callback: html => handleFightRollSubmit(html, targetToken, ctx)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleFightRollSubmit(html, targetToken, ctx){

    let roll;

    //////////////////////Guns and bullets check///////////////////////
    if ((ctx.SkillType == "speed") &&  
        ((ctx.actor.system.equipedWeapon.gun == "") || 
        (ctx.actor.items.get(ctx.actor.system.equipedWeapon.gun).system.magazineCurrent == 0)) ||
        (ctx.actor.items.get(ctx.actor.system.equipedWeapon.gun).flags.unknownarmies2e.magazineChosen == null)){
            const message = game.i18n.localize("UA.FightRollD.AmmunitionCheck");
            await Error(roll, ctx, message);
            return
    }
    
    //////////////////////Token owners////////////////////////////////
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

    //////////////////////Combatant data////////////////////////////////
    const combatant = ctx.token.combatant;
    if (combatant && combatant.actorId !== ctx.actor.id) return;
    const state = combatant.flags[game.system.id].battle;
    const CombFlags = foundry.utils.deepClone(combatant.getFlag("unknownarmies2e", "battle") || {});

    //////////////////////Target combatant data////////////////////////////////
    const TargetCombatant = targetToken.document.combatant;
    const TargetState = TargetCombatant.flags[game.system.id].battle;
    const CombDodge = TargetState.Dodge;
    const CombConcentration = TargetState.Concentration.UnderConcentration;
    console.log("Чек уворотов ", CombDodge);
    //let CombRollDodge = 0;

    //////////////////////Box check///////////////////////////////////
    const passion = html.find("#toggle-passion").is(':checked');
    const Feint = html.find("#toggle-feint").is(':checked');
    const SuppressiveFire = html.find("#toggle-suppressive").is(':checked');

    /////////////////////Handroll check//////////////////////////////////
    if(html.find("#toggle-handroll").is(":checked")){
        ctx.handroll = Number(html.find('input[name="handrolly"]').val());
        roll = await new Roll(`${ctx.handroll}`).evaluate();
    }
    else {
        roll = await new Roll("1d100").evaluate();
    }

    const ResultPrep = await RollPrep(roll.total, ctx, passion);
    let DiceVal = ResultPrep.DiceVal;
    let tens = ResultPrep.tens;
    let units = ResultPrep.units;

    /////////////////Feint check//////////////////////////
    console.log("Чек на атаку финтом ", state.Feint.UnderFeint);

    if ((state.Feint.UnderFeint == true) && (state.ActorId == targetToken.tokenId)) {
        DiceVal = units * 11;
        if (DiceVal == 0) DiceVal = 100;

        CombFlags.Feint.RoundCount = 0;
        CombFlags.Feint.UnderFeint = false;
        CombFlags.Feint.actorId = "";

        await combatant.setFlag("unknownarmies2e", "battle", CombFlags);

        await manageEffects(false, combatant.token, "feint");
    }

    let Result = MakeDecision(DiceVal, ResultPrep.doubledice, true, ctx);

    /////////////////SuppressiveFire check//////////////////////////
    if (SuppressiveFire){
        const CurrentWeapon = ctx.actor.items.get(ctx.actor.system.equipedWeapon.gun);
        const WeaponType = CurrentWeapon.system.type
        if ((WeaponType == "")||(WeaponType == "handle")) {
            const message = game.i18n.localize("UA.FightRollD.SuppressiveFire.GunTypeCheck");
            await Error(roll, ctx, message);
            return
        }

        const SuppressionBullets = Number(html.find('[name="SuppressiveBullets"]').val());
        console.log("Количество пуль на подавление", SuppressionBullets);
        if ((SuppressionBullets < 4)||(SuppressionBullets>CurrentWeapon.system.magazineCurrent))
        {
            const message = game.i18n.localize("UA.FightRollD.SuppressiveFire.BulletsCheck");
            await Error(roll, ctx, message);
            return
        }

        const FireArmWeapon = ctx.actor.items.get(ctx.actor.system.equipedWeapon.gun);
        const NewMagazine = FireArmWeapon.system.magazineCurrent - SuppressionBullets;

        const CurMag = FireArmWeapon.getFlag("unknownarmies2e", "magazineChosen");
        await UpdateMagazine(FireArmWeapon, CurMag, NewMagazine)

        await roll.toMessage({
            speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
            flavor: `
                <div>
                    <b>${ctx.item.name}</b><br>
                    <b>${game.i18n.localize("UA.FightRollD.SuppressiveFire.Message")}</b><br>
                    ${DiceVal} → ${Result.resultType}
                </div>
            `,
            flags: {
                mysystem: {
                    cssClass: Result.cssClass
                }
            }
        });

        if (Result.decision <= 3) {

            CombFlags.Suppression.Suppress = true;
            CombFlags.Suppression.SuppressTokenId.push({tokenId: targetToken.id});
            await combatant.setFlag("unknownarmies2e", "battle", CombFlags);
            await manageEffects(true, ctx.token, "suppress");

            let SuppressionPower = 0;
            switch (true){
                case SuppressionBullets <= 10:
                    SuppressionPower = 10;
                    break
                case SuppressionBullets > 10 && SuppressionBullets <= 20:
                    SuppressionPower = 20;
                    break
                case SuppressionBullets > 20:
                    SuppressionPower = 30;
                    break
            }

            await TargetSuppressiveFire(targetToken, SuppressionPower);
        }

        if (WeaponType != "automatic") return
    }

    /////////////////Dodge check//////////////////////////
    if(CombDodge && (Feint == false) && (Result.decision <= 3)){
        console.log("Наличие уворотов у цели подтверждено");
        const dodge = await DefenseManager.request(targetToken, DiceVal);
        console.log("Успешно отработаны функции защиты");
        console.log(dodge);
        if ((dodge.success == true) && (dodge.decision <= 3)) ctx.difficult = dodge.roll;
        Result = MakeDecision(DiceVal, ResultPrep.doubledice, true, ctx);
    }
    /////////////////////////////////////////////////////

    roll = await new Roll(`${DiceVal}`).evaluate();
        
    if (Feint){
        if(Result.decision <= 3){

            CombFlags.Feint.RoundCount = 1;
            CombFlags.Feint.UnderFeint = true;
            CombFlags.Feint.actorId = targetToken.id;

            await combatant.setFlag("unknownarmies2e", "battle", CombFlags);
            await manageEffects(true, combatant.token, "feint");

            const TargetCombFlags = foundry.utils.deepClone(TargetCombatant.getFlag("unknownarmies2e", "battle") || {});

            if ((isGM)&&(EnemyOwnerId === undefined)) {
			    TargetCombFlags.Feint.RoundCount = 1;
			    await TargetCombatant.setFlag("unknownarmies2e", "battle", TargetCombFlags);
			    await manageEffects(true, targetToken, "underfeint");
            }
            else {
                game.socket.emit(
                    "system.unknownarmies2e",{
                        type: "COMBANTANT_UPDATE",
                        effect: "UnderFeint",
                        tokenId: targetToken.id,
                        TargetCombFlags
                    }
                );
            }
        }

        await roll.toMessage({
            speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
            flavor: `
                <div>
                    <b>${ctx.item.name}</b><br>
                    <b>${game.i18n.localize("UA.FightRollD.Dodge.Message")}</b><br>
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
    else {

        let Part = html.find("#bodyPartSelect").val();
        console.log(Part);
        const Damage = await damageCalc(tens, units, targetToken, Result.decision, ctx, Part);

        if (Damage.Enemy != 0) DamageActor(targetToken.id, Damage.Enemy, Part, Damage.EnemyHeaviness, "");
    
        if (Damage.Self != 0) {
            Part = "body";
            DamageActor(ctx.token.id, Damage.Self, Part, Damage.SelfHeaviness, "");
        }

        await roll.toMessage({
            speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
            flavor: `
                <div>
                    <b>${ctx.item.name}</b><br>
                    <b>Damage enemy = ${Damage.Enemy}</b><br>
                    <b>Damage self = ${Damage.Self}</b><br>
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

    game.user.updateTokenTargets([]);
}

async function damageCalc(tens, units, targetToken, decision, ctx, Part){
    let Damage = 0;
    let SelfDamage = 0;

    if (ctx.SkillType == "body"){
        
        let MeleeWeapon;
        let MeleeWeaponDamage = 0;
        let Sharp = false;
        if (ctx.actor.system.equipedWeapon.handtohand != ""){
            MeleeWeapon = ctx.actor.items.get(ctx.actor.system.equipedWeapon.handtohand);
            MeleeWeaponDamage = MeleeWeapon.system.damage;
            Sharp = MeleeWeapon.system.sharp;
        }

        switch (decision){
            case 1:
                Damage = MeleeDamage(tens, units) + MeleeWeaponDamage;
                break;
            case 2:
                if (MeleeWeaponDamage > 4) Damage = FireArmDamage(tens, units, false, 0) +  MeleeWeaponDamage;
                else Damage = MeleeDamage(tens, units) +  MeleeWeaponDamage;
                break;
            case 3:
                Damage = MeleeDamage(tens, units) + MeleeWeaponDamage;
                break;
            case 5:
                if (Sharp) Damage = 1;
                break;
            case 6:
                if (Sharp) Damage = 1;
                SelfDamage = MeleeWeaponDamage;
                break;
            case 7:
                if (Sharp) Damage = 1;
                SelfDamage = 20 + MeleeWeaponDamage;
                break;
        }
    }
    else {

        let FireArmWeapon;
        let FireArmWeaponDamage = 0;
        let NonLetal = false;
        let BPVest = targetToken.actor.system.equipedArmor.vest;
        let Helmet = targetToken.actor.system.equipedArmor.helmet;

        FireArmWeapon = ctx.actor.items.get(ctx.actor.system.equipedWeapon.gun);
        FireArmWeaponDamage = FireArmWeapon.system.damage;

        if(((Part == "body") && (BPVest == false)) || ((Part == "head")&&(Helmet == false))) NonLetal = false;
        else NonLetal = true;

        switch (decision){
            case 1:
                Damage = FireArmWeaponDamage;
                break;
            case 2:
                if (NonLetal == false) Damage = FireArmDamage(tens, units, true, FireArmWeaponDamage);
                else Damage = MeleeDamage(tens, units);
                break;
            case 3:
                if (NonLetal == false) Damage = FireArmDamage(tens, units, true, FireArmWeaponDamage);
                else Damage = MeleeDamage(tens, units);
                break;
            case 5:
                Damage = 0;
                break;
            case 6:
                Damage = 0;
                break;
            case 7:
                Damage = 0;
                break;
        }

        if((Helmet == true) && (Part == "head")) {
            const headdecision = await new Roll("1d4").evaluate();
            switch (headdecision.total) {
                case 1:
                    ui.notifications.info("Подбрось монетку на падение от попадания");
                    break;
                case 2:
                    ui.notifications.info("сбил каску с головы опонента");
                    break;
                case 3:
                    ui.notifications.info("сбил каску с головы опонента");
                    break;
                case 4:
                    ui.notifications.info("рикошет");
                    break;
            }
        }

        const NewMagazine = FireArmWeapon.system.magazineCurrent - 1;
        
        const CurMag = FireArmWeapon.getFlag("unknownarmies2e", "magazineChosen");
        await UpdateMagazine(FireArmWeapon, CurMag, NewMagazine)
    }

    let EnemyHeaviness = SeverityOfDamage(targetToken.actor.system.maxhp, Damage);
    let SelfHeaviness = SeverityOfDamage(ctx.actor.system.maxhp, SelfDamage);

    return{
        Enemy: Damage,
        EnemyHeaviness: EnemyHeaviness,
        Self: SelfDamage,
        SelfHeaviness: SelfHeaviness
    }
}

function SetupDialog(html, ctx, targetToken){
    const CurrentWeapon = ctx.actor.items.get(ctx.actor.system.equipedWeapon.gun);
    const WeaponType = CurrentWeapon.system.type;
    recalc(html, ctx);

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
        recalc(html, ctx);
    });

    html.find ("#bodyPartSelect").on("change", (ev) => {
        const value = ev.currentTarget.value;
        if (ctx.SkillType != "body") {
            let NewDifficult = 0;
            let NewShift = 0;
            switch (value) {
                case "body":
                    DeleteWindowBuff(ctx, "BodyPartChoose");
                    NewDifficult = 0;
                    break;
                case "head":
                    NewShift = 10;
                    NewDifficult = 50;
                    break;
                case "leftArm":
                    NewDifficult = 40;
                    break;
                case "rightArm":
                    NewDifficult = 40;
                    break;
                case "leftLeg":
                    NewDifficult = 30;
                    break;
                case "rightLeg":
                    NewDifficult = 30;
                    break;
            }

            if(NewDifficult != 0) {
                let FindBodyBuff = -1;
                for (let i = 0; i < ctx.WindowEffects.length; i++) {
                    if (ctx.WindowEffects[i].name == "BodyPartChoose") FindBodyBuff = i;
                }
                if (FindBodyBuff != -1) {
                    ctx.WindowEffects[FindBodyBuff].difficult = NewDifficult;
                    ctx.WindowEffects[FindBodyBuff].shift = NewShift;
                }
                else {
                    ctx.WindowEffects.push({
                        name: "BodyPartChoose",
                        difficult: NewDifficult,
                        shift: NewShift
                    });
                }
            }

            recalc(html, ctx);
        }
    });

    html.find ("#ChooseConcentration").on("change", async (ev) => {
        const value = ev.currentTarget.value;
        const combatant = ctx.token.combatant;
        const CombFlags = foundry.utils.deepClone(combatant.getFlag("unknownarmies2e", "battle") || {});
        if(value != 0) {
            CombFlags.Concentration.ConcPower = value;
            CombFlags.Concentration.UnderConcentration = true;
            CombFlags.Concentration.TokenId = targetToken.id;
            await manageEffects(true, combatant.token, "concentration");
        }
        else {
            CombFlags.Concentration.ConcPower = value;
            CombFlags.Concentration.UnderConcentration = false;
            CombFlags.Concentration.TokenId = "";
            await manageEffects(false, combatant.token, "concentration");
        }
        await combatant.setFlag("unknownarmies2e", "battle", CombFlags);
        html.find('input[name="shifty"]').val(value).trigger('change');
    });

    html.find("#toggle-suppressive").on("change", (ev) => {
        if(ev.target.checked) {
            html.find('[name="SuppressiveBullets"]').prop("disabled", false);
            html.find('input[name="SuppressiveBullets"]').val(3).trigger('change');
        }
        else {
            html.find('input[name="SuppressiveBullets"]').val(0).trigger('change');
            html.find('[name="SuppressiveBullets"]').prop("disabled", true);
        }
    });

    html.find('input[name="SuppressiveBullets"]').on("change", (ev) => {
        
        const value = ev.currentTarget.value;
        let NewDifficult = 0;
        let NewShift = 0;
        console.log(WeaponType);
        if (WeaponType == "automatic") {
            switch (true){
                case value == 0:
                    DeleteWindowBuff(ctx, "burstfm");
                    break;
                case value == 3:
                    NewDifficult = 0;
                    NewShift = 10;
                    break;
                case value > 3:
                    NewDifficult = 20;
                    NewShift = 40;
                    break;
            }
        }

        if(value != 0) {
            let FindBodyBuff = -1;
            for (let i = 0; i < ctx.WindowEffects.length; i++) {
                if (ctx.WindowEffects[i].name == "burstfm") FindBodyBuff = i;
            }
            if (FindBodyBuff != -1) {
                ctx.WindowEffects[FindBodyBuff].difficult = NewDifficult;
                ctx.WindowEffects[FindBodyBuff].shift = NewShift;
            }
            else {
                ctx.WindowEffects.push({
                    name: "burstfm",
                    difficult: NewDifficult,
                    shift: NewShift
                });
            }
        }

        recalc(html, ctx);
    });

    ///////////////////////////////Widgets block///////////////////////////////////

    if(ctx.SkillType == "speed") html.find("#toggle-feint").prop("disabled", true);
    if(ctx.SkillType == "body") html.find('[name="FullAuto"]').prop("disabled", true);
    if((ctx.SkillType == "body")||(WeaponType == "handle" )||(WeaponType == "")) html.find("#toggle-suppressive").prop("disabled", true);
    html.find('[name="SuppressiveBullets"]').prop("disabled", true);
}

async function TargetSuppressiveFire(targetToken, SuppressionPower) {

    const isGM = game.user.isGM;
    let ChooseTargets = true;
    let Target = targetToken;

    while (ChooseTargets) {

        const TargetCombatant = Target.document.combatant;

        const EnemyOwner = game.users.find(user =>
                                                user.active &&
                                                !user.isGM &&
                                                targetToken.actor.testUserPermission(user, "OWNER")
                                            );
        let EnemyOwnerId;
        if (EnemyOwner) {
            EnemyOwnerId = EnemyOwner.id;
        }
        
        const TargetCombFlags = foundry.utils.deepClone(TargetCombatant.getFlag("unknownarmies2e", "battle") || {});
                            
        if ((isGM)&&(EnemyOwnerId === undefined)) {
			TargetCombFlags.Suppression.UnderSuppression = true;
			TargetCombFlags.Suppression.SuppressionData.push({value: SuppressionPower});
			await TargetCombatant.setFlag("unknownarmies2e", "battle", TargetCombFlags);
			await manageEffects(true, Target, "suppressed");
        }
        else {
            game.socket.emit(
                "system.unknownarmies2e",{
                    type: "COMBANTANT_UPDATE",
                    effect: "Suppression",
                    tokenId: Target.id,
                    TargetCombFlags,
                    SuppressionPower
                }
            );
        }

        const Choose = await ChooseDialog(game.i18n.localize("UA.FightRollD.SuppressiveFireW.title"),
                                                game.i18n.localize("UA.FightRollD.SuppressiveFireW.FirstCh"),
                                                game.i18n.localize("UA.FightRollD.SuppressiveFireW.SecondCh"));
        ChooseTargets = Choose.value;

        if (ChooseTargets == true){
            Target = await SelectTarget();
            if (!Target) {
                console.log("Выбор цели отменён");
                return;
            }
            console.log("Цель:", Target.name);
        }
    }
}

async function Error(roll, ctx, message){
    const zero = 0;
    roll = await new Roll(`${zero}`).evaluate();

    game.user.updateTokenTargets([]);

    ui.notifications.error(message);

    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({actor: ctx.actor }),
        flavor: `
            <div>
                <b>${ctx.item.name}</b><br>
                <b>${message}</b><br>
                ${roll.total}
            </div>
        `,
        flags: {
            mysystem: {
                cssClass: ""
            }
        }
    });
}

function DeleteWindowBuff(ctx, buffname) {
    for(let i = 0; i < ctx.WindowEffects.length; i++) {
        if (ctx.WindowEffects[i].name == buffname) ctx.WindowEffects.splice(i, 1);
    }
}