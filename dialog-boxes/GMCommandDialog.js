import { DamageActor,
         ApplyHealDamage,
         HPratio,
         SelectTarget,
         SeverityOfDamage } from "../BaseMechanics/DamageControl.js";
import { manageEffects } from "../BaseMechanics/StatusEffects.js";


export async function GMCommandDialog() {

    new Dialog({
        title: game.i18n.localize("UA.GMComm.title"),
        content: "<p>Выберите команду:</p>",

        buttons: {

            command1: {
                label: "Нанести урон",
                callback: () => {
                     GMDealDamage();
                }
            },

            command2: {
                label: "Вылечить ранение",
                callback: () => {
                    GMHealInjury();
                }
            },

            command3: {
                label: "Изменить хп",
                callback: () => {
                    GMAddHp();
                }
            },

            command4: {
                label: "Добавить статус",
                callback: () => {
                    GMAddStatus();
                }
            }
        }
    }, {
        width: 240
    }).render(true);
}

//////////////////////////////Функция 1///////////////////////

async function GMDealDamage(){

    const targetToken = await SelectTarget();
    if (!targetToken) {
        //console.log("Выбор цели отменён");
        return;
    }

    console.log("Цель:", targetToken.name);
    
    let buff = 0;
    let damage = 0;
    const content = `
        <div class="GMFunction1">
            <section class="BuffDebuffRow">
			    <div class="selectColoumn">
				    <select name="bodyPart" id="bodyPartSelect">
					    <option value="body">Тело</option>
					    <option value="head">Голова</option>
					    <option value="leftArm">Левая рука</option>
					    <option value="rightArm">Правая рука</option>
					    <option value="leftLeg">Левая нога</option>
					    <option value="rightLeg">Правая нога</option>
				    </select>
			    </div>
			
			    <div class="shiftColoumn">
				    <label>Ранение</label>
				    <input type="string" name="injury" value=""/>
			    </div>

			    <div class="difficultyColoumn">
				    <label>Урон</label>
				    <input type="number" name="dealdamage" value="${damage}"/>
			    </div>
		    </section>
        </div>
    `;

    const buttons = CreateButtons1(targetToken);

    const dialog = new Dialog({
        title: "Судьба",
        content: content,
        buttons: buttons,
        default: "ready",
        render: html => SetupDialog(html, targetToken)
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

function CreateButtons1(targetToken){
    return {
        ready: {
            label: "Ready",
            callback: html => handleGMFunction1(html, targetToken)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleGMFunction1(html, targetToken){

    const actor = targetToken.actor;

    const Part = html.find("#bodyPartSelect").val();
    console.log(Part);
    const Injury = html.find('input[name="injury"]').val();
    console.log(Injury);
    const damagevalue = Number(html.find('input[name="dealdamage"]').val());
    
    const EnemyHeaviness = SeverityOfDamage(actor.system.maxhp, damagevalue);

    DamageActor(targetToken.id, damagevalue, Part, EnemyHeaviness, Injury);
    
    game.user.updateTokenTargets([]);
}

//////////////////////////////Функция 2///////////////////////

async function GMHealInjury(){

    const targetToken = await SelectTarget();
    if (!targetToken) {
        //console.log("Выбор цели отменён");
        return;
    }

    console.log("Цель:", targetToken.name);

    const InjuriItems = targetToken.actor.items.filter(item => item.type === "injury");
    
    let buff = 0;
    let heal = 0;

    const injuryOptions = InjuriItems.map(item => {
        let color = "";

        if (item.system.heaviness === "Minor") {
            color = "#32CD32";
        } 
        else if (item.system.heaviness === "Moderate") {
            color = "#FFFF00";
        } 
        else if (item.system.heaviness === "Significant") {
            color = "#FF4500";
        }

        return `
            <option
                value="${item.id}"
                data-heaviness="${item.system.heaviness}"
                style="background-color: ${color};"
            >
                ${item.name}
            </option>
        `;
    }).join("");

    const content = `
        <div class="GMFunction1">
            <section class="BuffDebuffRow">

                <select name="HealInjury" id="HealInjurySelect">
                    <option value="">-- Выберите травму --</option>
                    ${injuryOptions}
                </select>

                <div class="difficultyColoumn">
                    <label>Сколько вылечить</label>
                    <input type="number" name="dealdamage" value="${heal}"/>
                </div>

            </section>
        </div>
    `;

    const buttons = CreateButtons2(targetToken);

    const dialog = new Dialog({
        title: "Судьба",
        content: content,
        buttons: buttons,
        default: "ready",
        render: html => SetupDialog(html, targetToken)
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

function CreateButtons2(targetToken){
    return {
        ready: {
            label: "Ready",
            callback: html => handleGMFunction2(html, targetToken)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleGMFunction2(html, targetToken){

    const itemId = html.find('#HealInjurySelect').val();
    const healvalue = Number(html.find('input[name="dealdamage"]').val());

    await ApplyHealDamage(targetToken.id, itemId, healvalue);
    
    game.user.updateTokenTargets([]);
}

//////////////////////////////Функция 3///////////////////////
async function GMAddHp() {
    new Dialog({
        title: "Судьба",
        content: "<p>Какое хп хотите изменить?:</p>",

        buttons: {

            command1: {
                label: "Максимальное",
                callback: () => {
                    Function3("Max");
                }
            },

            command2: {
                label: "Текущее",
                callback: () => {
                    Function3("Current");
                }
            }
        }
    }).render(true);
}

async function Function3(HpType){

    const targetToken = await SelectTarget();
    if (!targetToken) {
        //console.log("Выбор цели отменён");
        return;
    }

    console.log("Цель:", targetToken.name);
    
    let buff = 0;
    const content = `
        <div class="GMFunction3">
            <div class="difficultyColoumn">
				<label>Значение</label>
				<input type="number" name="MakeBuff" value="${buff}"/>
			</div>
        </div>
    `;

    const buttons = CreateButtons3(targetToken, HpType);

    const dialog = new Dialog({
        title: "Судьба",
        content: content,
        buttons: buttons,
        default: "ready",
        render: html => SetupDialog(html, targetToken)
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

function CreateButtons3(targetToken, HpType){
    return {
        ready: {
            label: "Ready",
            callback: html => handleGMFunction3(html, targetToken, HpType)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleGMFunction3(html, targetToken, BuffType){

    const actor = targetToken.actor;
    const buffValue = Number(html.find('input[name="MakeBuff"]').val());
    console.log("Значение хп ", buffValue);   
    
    let NewHP = 0;
    if (BuffType == "Max") {
        console.log("Меняем максимальное хп");
        console.log("текущее хп: ", actor.system.maxhp);
        NewHP = actor.system.maxhp + buffValue;
        console.log("новое хп: ", NewHP);

        await actor.update({
            "system.maxhp":
                NewHP
        });
    }
    else if (BuffType == "Current") {
        console.log("Меняем текущее хп");
        console.log("текущее хп: ", actor.system.hp);
        NewHP = actor.system.hp + buffValue;
        console.log("новое хп: ", NewHP);

        await actor.update({
            "system.hp":
                NewHP
        });
    }

    HPratio(actor);
    
    game.user.updateTokenTargets([]);
}

//////////////////////////////Функция 4///////////////////////
async function GMAddStatus() {
    new Dialog({
        title: "Судьба",
        content: "<p>Какой статус хотите добавить?:</p>",

        buttons: {

            command1: {
                label: "Подавление",
                callback: () => {
                    Function4("Suppressed");
                }
            },

            command2: {
                label: "Укрытие",
                callback: () => {
                    Function4("Cover");
                }
            },

            command3: {
                label: "Вождение добавить",
                callback: () => {
                    Function4("DrivingAdd");
                }
            },

            command4: {
                label: "Вождение убрать",
                callback: () => {
                    Function4("DrivingDelete");
                }
            }
        }
    }).render(true);
}

async function Function4(BuffType){

    const targetToken = await SelectTarget();
    if (!targetToken) {
        //console.log("Выбор цели отменён");
        return;
    }

    console.log("Цель:", targetToken.name);
    
    let buff = 0;
    const content = `
        <div class="GMFunction4">
            <div class="difficultyColoumn">
				<label>Значение</label>
				<input type="number" name="MakeBuff" value="${buff}"/>
			</div>
        </div>
    `;

    const buttons = CreateButtons4(targetToken, BuffType);

    const dialog = new Dialog({
        title: "Судьба",
        content: content,
        buttons: buttons,
        default: "ready",
        render: html => SetupDialog(html, targetToken)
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

function CreateButtons4(targetToken, BuffType){
    return {
        ready: {
            label: "Ready",
            callback: html => handleGMFunction4(html, targetToken, BuffType)
        },
        cancel: {
            label: "Cancel"
        }
    };
}

async function handleGMFunction4(html, targetToken, BuffType){
    
    if (BuffType == "DrivingAdd") {
        await manageEffects(true, targetToken, "driving");
    }
    else if (BuffType == "DrivingDelete") {
        await manageEffects(false, targetToken, "driving");
    }
    else {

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

        //////////////////////Target combatant data////////////////////////////////
        const TargetCombatant = targetToken.document.combatant;

        const buffValue = Number(html.find('input[name="MakeBuff"]').val());
        console.log("Значение бафа ", buffValue);
        if (buffValue <= 0) { 
            ui.notifications.error("Введите значение больше нуля");
            return
        }
        
        const TargetCombFlags = foundry.utils.deepClone(TargetCombatant.getFlag("unknownarmies2e", "battle") || {});
    
        if (BuffType == "Suppressed") {
            TargetCombFlags.Suppression.UnderSuppression = true;
	        TargetCombFlags.Suppression.SuppressionData.push({value: buffValue});
	        await TargetCombatant.setFlag("unknownarmies2e", "battle", TargetCombFlags);
	        await manageEffects(true, targetToken, "suppressed");
        }
        else if (BuffType == "Cover") {
            TargetCombFlags.Cover.UnderCover = true;
            TargetCombFlags.Cover.CoverVal = buffValue;
	        await TargetCombatant.setFlag("unknownarmies2e", "battle", TargetCombFlags);
	        await manageEffects(true, targetToken, "cover");
        }
    }
    
    game.user.updateTokenTargets([]);
}

function SetupDialog(html, targetToken){

}