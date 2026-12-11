import { ChooseDialog } from "./dialog-boxes/ChooseDialog.js";
import { GMCommandDialog } from "./dialog-boxes/GMCommandDialog.js";

import { DefenseManager } from "./BaseMechanics/DefenseManager.js";

import { CharacterDataModel } from "./DataTemp/Actors/character-data.js";

import { SkillDataModel } from "./DataTemp/Items/skill-data.js";
import { MeleeWeaponDataModel, FireArmWeaponDataModel } from "./DataTemp/Items/weapon-data.js";
import { ArtifactDataModel } from "./DataTemp/Items/artifact-data.js";
import { InventoryDataModel } from "./DataTemp/Items/inventory-data.js";
import { InjuryDataModel } from "./DataTemp/Items/injury-data.js";
import { RitualDataModel } from "./DataTemp/Items/ritual-data.js";
import { SpellDataModel } from "./DataTemp/Items/spell-data.js";
import { manageEffects } from "./BaseMechanics/StatusEffects.js";

import { GMMonitor } from "./BaseMechanics/GMinfo.js";

import { ApplyHealDamage } from "./BaseMechanics/DamageControl.js";

import { activateMainTab } from "./Tabs/MainTab.js";
import { activateItemTab,
		 initCaliberAutocomplete } from "./Tabs/ItemTab.js";

import { UASettings } from "./BaseMechanics/UASettings.js";

//Потом убрать надо
import { createRollContext } from "./BaseMechanics/Roll.js"
import { InitiativeRoll } from "./dialog-boxes/InitiativeRollDialog.js";

class MySystemActorSheet extends ActorSheet {
	static get defaultOptions() {
		return foundry.utils.mergeObject(super.defaultOptions, {
			classes: ["unknownarmies2e", "sheet", "actor"],
			template: "systems/unknownarmies2e/templates/actor-sheet.html",
			width: 800,
			height: 800,
			popOut: true,
			resizable: false,
			tabs: [{
				navSelector: ".sheet-tabs",
				contentSelector: ".sheet-body",
				initial: "main"
			}]
		});
	}

	async getData() {
		const data = await super.getData();
		
		if (game.user.isGM) console.log("Data from shablon:", data);

		data.config = CONFIG.mysystem;

		const skills = this.actor.items.filter(i => i.type === "skill");

		data.bodySkills = skills.filter(s => s.system.characteristics === "body");
		data.speedSkills = skills.filter(s => s.system.characteristics === "speed");
		data.mindSkills = skills.filter(s => s.system.characteristics === "mind");
		data.soulSkills = skills.filter(s => s.system.characteristics === "soul");

		data.meleeweapons = this.actor.items.filter(i => i.type === "meleeweapon");

		data.firearmweapons = this.actor.items.filter(i => i.type === "firearmweapon");

		data.artifacts = this.actor.items.filter(i => i.type === "artifact");

		const injuries = this.actor.items.filter(i => i.type === "injury");

		data.head = injuries.filter(s => s.system.bodypart === "head");
		data.leftArm = injuries.filter(s => s.system.bodypart === "leftArm");
		data.rightArm = injuries.filter(s => s.system.bodypart === "rightArm");
		data.body = injuries.filter(s => s.system.bodypart === "body");
		data.leftLeg = injuries.filter(s => s.system.bodypart === "leftLeg");
		data.rightLeg = injuries.filter(s => s.system.bodypart === "rightLeg");

		const rituals = this.actor.items.filter(i => i.type === "ritual");

		const spells = this.actor.items.filter(i => i.type === "spell");

		data.stressRange = Array.from({ length: 10 }, (_, i) => i + 1);
		data.stressRange2 = Array.from({ length: 5 }, (_, i) => i + 1);

		const Athletic = this.actor.items.filter(i => i.type === "skill" && i.system.subtype === "Athletic");
		if (Athletic.length !== 0) data.MoveMent = Math.floor(Athletic[0].system.value / 6);
		else data.MoveMent = 0;

		for (const gun of data.firearmweapons) {
			gun.magazines = gun.getFlag("unknownarmies2e", "magazinesInfo") ?? [];
			gun.WeaponType = gun.getFlag("unknownarmies2e", "WeaponType") ?? [];
		}

		data.equipedWeapon = this.actor.system.equipedWeapon;
		
		let SkillsSumm = 0;
		for (let i =0; i < skills.length; i++) {
			if (skills[i].system.subtype != "Initiative") SkillsSumm = SkillsSumm + skills[i].system.value;
		}
		SkillsSumm = SkillsSumm - 15*9;

		data.BaseCharacteristicsSummary =	this.actor.system.MainCharacteristics.body +
											this.actor.system.MainCharacteristics.speed +
											this.actor.system.MainCharacteristics.mind +
											this.actor.system.MainCharacteristics.soul;
		data.SkillSummary = SkillsSumm;

		data.HomeBrewRules = UASettings.HomeBrewRule;

		return data;
	}

	async _updateObject(event, formData) {

		// Update actor
		await super._updateObject(event, formData);

		// Transform formData into normal object
		const data = foundry.utils.expandObject(formData);

		if (!data.items) return;

		const updates = [];

		for (let [itemId, itemData] of Object.entries(data.items)) {
			updates.push({
				_id: itemId,
				...itemData
			});
		}

		if (updates.length > 0) {
			await this.actor.updateEmbeddedDocuments("Item", updates);
		}
	}

	activateListeners(html) {
		super.activateListeners(html);

		activateMainTab(this, html);
		activateItemTab(this, html);

		html.find(".melee, .firearm, .artifact, .inventoryItem, .skill").on("contextmenu", this._onDeleteItem.bind(this));

		const updateColor = () => {
            const option = select.options[select.selectedIndex];
            select.style.backgroundColor = option.style.backgroundColor;
        };

		initCaliberAutocomplete(this, html);
	}

	async _onDeleteItem(event) {
		if (!event.shiftKey) return;
		const itemId = event.currentTarget.dataset.itemId;
		const item = this.actor.items.get(itemId);
		await item.delete();
	}
}

Actors.registerSheet("mysystem", MySystemActorSheet, {
  types: ["character"],
  makeDefault: true
});

Hooks.once("init", () => {

	CONFIG.Actor.dataModels = {
		character: CharacterDataModel
	};

	CONFIG.Item.dataModels = {
		skill: SkillDataModel,
		meleeweapon: MeleeWeaponDataModel,
		firearmweapon: FireArmWeaponDataModel,
		artifact: ArtifactDataModel,
		inventory: InventoryDataModel,
		injury: InjuryDataModel,
		ritual: RitualDataModel,
		spell: SpellDataModel
	};

	CONFIG.Actor.documentClass = Actor;

});

Hooks.on("createActor", async (actor, options, userId) => {

    if (actor.type !== "character") return;

    if (userId !== game.user.id) return;

    await actor.createEmbeddedDocuments("Item", [
        {
			name: game.i18n.localize("UA.Skills.Athletic"),
			type: "skill",
			system: {
				characteristics: "body",
				value: 15,
				subtype: "Athletic"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
        {
			name: game.i18n.localize("UA.Skills.Fight"),
			type: "skill",
			system: {
				characteristics: "body",
				value: 15,
				subtype: "Fight"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Dodge"),
			type: "skill",
			system: {
				characteristics: "speed",
				value: 15,
				subtype: "Dodge"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Drive"),
			type: "skill",
			system: {
				characteristics: "speed",
				value: 15,
				subtype: "Other"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Initiative"),
			type: "skill",
			system: {
				characteristics: "speed",
				value: 0,
				subtype: "Initiative"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Education"),
			type: "skill",
			system: {
				characteristics: "mind",
				value: 15,
				subtype: "Other"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Notice"),
			type: "skill",
			system: {
				characteristics: "mind",
				value: 15,
				subtype: "Other"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Conceal"),
			type: "skill",
			system: {
				characteristics: "mind",
				value: 15,
				subtype: "Other"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Charm"),
			type: "skill",
			system: {
				characteristics: "soul",
				value: 15,
				subtype: "Other"
			}
		}
	]);
	await actor.createEmbeddedDocuments("Item", [
		{
			name: game.i18n.localize("UA.Skills.Lying"),
			type: "skill",
			system: {
				characteristics: "soul",
				value: 15,
				subtype: "Other"
			}
		}
	]);

	await actor.setFlag("unknownarmies2e", "HPpercent", 0);
	await actor.setFlag("unknownarmies2e", "healthy", true);
	await actor.setFlag("unknownarmies2e", "wounded", false);
	await actor.setFlag("unknownarmies2e", "needAmbulance", false);
	await actor.setFlag("unknownarmies2e", "inventory1", "");
	await actor.setFlag("unknownarmies2e", "inventory2", "");
});

Hooks.once("init", function() {
	CONFIG.mysystem = {};

	Handlebars.registerHelper("getSkillIcon", function(subtype) {

		switch(subtype) {

			case "Fight":
				return "systems/unknownarmies2e/assets/Fist.png";
			case "Initiative":
				return "systems/unknownarmies2e/assets/Initiative.png";
			case "Athletic":
				return "systems/unknownarmies2e/assets/Athletic.png";
			case "Dodge":
				return "systems/unknownarmies2e/assets/Dodge.png";
			case "Heal":
				return "systems/unknownarmies2e/assets/Heal.png";
			case "Magick":
				return "systems/unknownarmies2e/assets/Magick.png";
			default:
				return "systems/unknownarmies2e/assets/ZAGLUSHKA.png";
		}
	});

	Handlebars.registerHelper("getObsessionIcon", function(obsession) {

		if (obsession){
			return "systems/unknownarmies2e/assets/Point.png";
		} else {
			return "systems/unknownarmies2e/assets/ZAGLUSHKA.png";
		}
	});
});

Hooks.on("renderChatMessage", (message, html) => {
	const cssClass = message.flags?.mysystem?.cssClass;
	if (!cssClass) return;

	html.find(".dice-roll").addClass(cssClass);
});

Hooks.once("ready", () => {
	console.log("REGISTERING SOCKET");
	DefenseManager.initialize();
	game.socket.on(
		"system.unknownarmies2e",
		async (data) => {
			console.log("SOCKET RECEIVED", game.user.name, data);
			if ((data.type == "DEFENSE_RESULT") ||
				(data.type == "CHOOSE_RESULT")) return;

			const token = canvas.tokens.get(data.tokenId);
			if (!token) {
				console.error("Token not found:", data.tokenId);
				return;
			}

			const actor = token.actor;
			if (!actor) {
				console.error("Actor not found:", data.tokenId, actor);
				return;
			}

			switch (data.type) {

				case "COMBANTANT_UPDATE":
					
					console.log("Запрос на обновление комбантанта получен");
					if (!game.user.isGM) return;
					console.log("GM PROCESSING");
					const TargetCombatant = token.document.combatant;
					if (data.effect == "Suppression") {
						data.TargetCombFlags.Suppression.UnderSuppression = true;
						data.TargetCombFlags.Suppression.SuppressionData.push({value: data.SuppressionPower});
						await TargetCombatant.setFlag("unknownarmies2e", "battle", data.TargetCombFlags);
						await manageEffects(true, token, "suppressed");
					}
					else if (data.effect == "UnderFeint"){
						data.TargetCombFlags.Feint.RoundCount = 1;
						await TargetCombatant.setFlag("unknownarmies2e", "battle", data.TargetCombFlags);
						await manageEffects(true, token, "underfeint");
					}
					break

				case "CHOOSE_DIALOG":
					console.log("Запрос на выбор получен");
					console.log(game.user.id, data.userId);
					if(game.user.id!==data.userId) return;

					console.log("Показываем окно выбора");

					const sasa = await ChooseDialog(game.i18n.localize("UA.MainTab.DodgeTitle"),
										game.i18n.localize("UA.MainTab.DodgeFirstCh"),
										game.i18n.localize("UA.MainTab.DodgeSecondCh"));

					console.log("Ну наворотили", sasa);

					game.socket.emit("system.unknownarmies2e",{

						type:"CHOOSE_RESULT",

						requestId: data.requestId,

						value: sasa.value
					});
					break

				case "REQUEST_DEFENSE":

					console.log("Запрос на защиту получен");

					let user = game.users.find(u =>
						u.active &&
						!u.isGM &&
						actor.testUserPermission(
							u,
							CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
						)
					);

					if (!user)	user = game.users.find(u => u.isGM && u.active);

					console.log("Показываем окно защиты");

					const data2 = {
						type:"SHOW_DEFENSE",

						requestId: data.requestId,

						userId: user.id,

						tokenId: data.tokenId,

						actorId: data.actorId,

						GMtoGM: false,

						AtackRoll: data.AttackRoll
					};

					console.log("Проверка передаваемых данных", data2)

					await DefenseManager._showDefenseDialog(data2);

					break;

				case "APPLY_DAMAGE":
					if (!game.user.isGM) return;
					console.log("GM PROCESSING");

					await ApplyDamage(data.tokenId, data.damage, data.part, data.heaviness, "");

					break;

				case "HEAL":
					if (!game.user.isGM) return;
					console.log("GM PROCESSING");	

					await ApplyHealDamage(data.tokenId, data.ItemId, data.healdamage);

					break;
			}
		}
	);
});

Hooks.once("ready", () => {
	if (!game.user.isGM) return;
    GMMonitor.open();
});

Hooks.on("updateActor", actor => {

    if (!game.user.isGM) return;

    GMMonitor.refresh();

});

Hooks.on("createCombatant", async (combatant, options, userId) => {

	if (!game.user.isGM) return;
	if (combatant.getFlag("unknownarmies2e", "battle")) return;


    await combatant.setFlag("unknownarmies2e", "battle", {
        Dodge: false,

		Feint: {
			RoundCount: 0,
			UnderFeint: false,
			ActorId: ""
		},

		Suppression: {
			Suppress: false,
			SuppressTokenId: [],
			UnderSuppression: false,
			SuppressionData: []
		},

		Concentration: {
			ConcPower: 0,
			UnderConcentration: false,
			TokenId: ""
		},

		Cover: {
			UnderCover: false,
			CoverVal: 0
		}
    });
});

Hooks.on("updateCombat", async (combat, changed) => {
	if (!game.user.isGM) return;
    if ("turn" in changed) {

		const combatant = combat.combatant;
		if (!combatant) return;

		const battle = combatant.getFlag(game.system.id, "battle");
		if (!battle) return;

		await combatant.setFlag(game.system.id, "battle", battle);
	}

	if ("round" in changed) {
		for (const combatant of combat.combatants) {
			const battle = foundry.utils.deepClone(
				combatant.getFlag(game.system.id, "battle")
			);

			if (!battle) continue;

			if (battle.Feint.RoundCount > 0) battle.Feint.RoundCount--;
			else {
				battle.Feint.UnderFeint = false;
				battle.Feint.ActorId = "";
				await manageEffects(false, combatant.token, "feint");
				await manageEffects(false, combatant.token, "underfeint");
			}

			battle.Suppression.Suppress = false;
			battle.Suppression.SuppressTokenId = [];
			battle.Suppression.UnderSuppression = false;
			battle.Suppression.SuppressionData = [];

			battle.Concentration.ConcPower = 0;
			battle.Concentration.UnderConcentration = false;
			battle.Concentration.TokenId = "";

			await manageEffects(false, combatant.token, "suppress");
			await manageEffects(false, combatant.token, "suppressed");
			await manageEffects(false, combatant.token, "concentration");
			await manageEffects(false, combatant.token, "cover");

			if (battle.Dodge == true){
				let CombUser = game.users.find(u =>
					u.active &&
					!u.isGM &&
					combatant.actor.testUserPermission(
						u,
						CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
					)
				);

				let Choose;
				if (!CombUser) {
					Choose = await ChooseDialog("Ловить лицом урон или нет?",
												"Продолжать уворачиваться",
												"Хочу что-то другое сделать");
				}
				else {
					
					const response = await DefenseManager.requestChoose(combatant.token.id, CombUser._id)

					console.log("Получен ответ от игрока:", response);

					Choose = response;
				}
				console.log("Ответ игрока: ", Choose);
				if ((Choose == false) || (Choose.value == false)){
					battle.Dodge = false;
					await manageEffects(false, combatant.token, "dodge");
				}
			}

			await combatant.setFlag(game.system.id, "battle", battle);
		}

		ui.notifications.info("Все проверки перед раундом выполнены");
	}
});

Hooks.on("deleteCombat", async (combat) => {
	if (!game.user.isGM) return;
    for (const combatant of combat.combatants) {

		console.log("Combatant removed:", combatant);

		await manageEffects(false, combatant.token, "dodge");
		await manageEffects(false, combatant.token, "feint");
		await manageEffects(false, combatant.token, "concentration");
		await manageEffects(false, combatant.token, "suppress");
		await manageEffects(false, combatant.token, "suppressed");

        const token = canvas.tokens.get(combatant.tokenId);

        if (!token) continue;

        await token.document.update({
            effects: []
        });
    }

});

Combat.prototype.rollInitiative = async function(ids, options = {}) {

    ids = Array.isArray(ids) ? ids : [ids];

    for (const id of ids) {

        const combatant = this.combatants.get(id);
        if (!combatant?.isOwner) continue;

        const item = combatant.actor.items.find(i => i.system.subtype === "Initiative");

        const ctx = createRollContext(combatant.token, combatant.actor, item, true);
		ctx.partial = 0;
		ctx.b1 = ctx.b2;
		ctx.success = ctx.b1 - 1;

        const result = await InitiativeRoll(ctx);

        await combatant.setFlag(game.system.id, "initiativeSuccess", result.success);

        await combatant.update({
            initiative: result.roll
        });

		ui.combat.render(true);
    }

    return this;
};

Hooks.on("renderCombatTracker", (app, html) => {
	const combat = app.viewed;
    if (!combat) return;

    for (const combatant of combat.combatants) {

        const element = html.find(
            `.combatant[data-combatant-id="${combatant.id}"]`
        );

        if (!element.length) continue;

        const initiative = element.find(".token-initiative");

        const success = combatant.getFlag(
            game.system.id,
            "initiativeSuccess"
        );

        if (success === true) {
            initiative.css("color", "green");
        }
        else if (success === false) {
            initiative.css("color", "red");
        }
    }
});

Hooks.once("init", () => {

    Combat.prototype._sortCombatants = function(a, b) {

        const initA = a.initiative ?? 0;
        const initB = b.initiative ?? 0;

        // ========================================
        // НАТУРАЛЬНАЯ 1 — ВСЕГДА ПЕРВЫЙ
        // ========================================

        if (initA === 1 && initB !== 1) {
            return -1;
        }

        if (initB === 1 && initA !== 1) {
            return 1;
        }

        // Если оба выбросили 1 — считаем равными
        if (initA === 1 && initB === 1) {
            return 0;
        }


        const successA = a.getFlag(
            game.system.id,
            "initiativeSuccess"
        );

        const successB = b.getFlag(
            game.system.id,
            "initiativeSuccess"
        );


        // ========================================
        // УСПЕШНЫЕ ХОДЯТ РАНЬШЕ ПРОВАЛЬНЫХ
        // ========================================

        if (successA !== successB) {
            return successA ? -1 : 1;
        }


        // ========================================
        // ОБА УСПЕШНЫЕ
        // БОЛЬШЕЕ ЧИСЛО ХОДИТ РАНЬШЕ
        // ========================================

        if (successA === true) {
            return initB - initA;
        }


        // ========================================
        // ОБА ПРОВАЛЬНЫЕ
        // МЕНЬШЕЕ ЧИСЛО ХОДИТ РАНЬШЕ
        // ========================================
		if (UASettings.HomeBrewRule) return initA - initB;
		else return initB - initA;
    };
});

Hooks.on("getSceneControlButtons", controls => {

    if (!game.user.isGM) return;

	const tokenControls = controls.find(control => control.name === "token");

    if (!tokenControls) {
        console.warn("UA2 | Token controls не найдены");
        return;
    }

    tokenControls.tools.push({
        name: "ua2Commands",
        title: "Команды ГМА",
        icon: "fas fa-user-secret",
        button: true,
        onClick: () => {GMCommandDialog()}
    });
});

Hooks.once("init", () => {
    Handlebars.registerHelper("eq", (a, b) => a === b);
});

Hooks.once("init", () => {
    game.settings.register("unknownarmies2e", "HomeBrewRule", {
        name: "UA.Settings.HomeBrewRule.Name",
        hint: "UA.Settings.HomeBrewRule.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: false,
        requiresReload: true
    });
	game.settings.register("unknownarmies2e", "FirstWoundPenalty", {
        name: "UA.Settings.FirstWoundPenalty.Name",
        hint: "UA.Settings.FirstWoundPenalty.Hint",
        scope: "world",
        config: true,
        type: Number,
		range: {
			min: 67,     // нижняя граница
			max: 75,    // верхняя граница
			step: 1     // шаг
		},
		default: 67,
        requiresReload: true
    });
	game.settings.register("unknownarmies2e", "SecondWoundPenalty", {
        name: "UA.Settings.SecondWoundPenalty.Name",
        hint: "UA.Settings.SecondWoundPenalty.Hint",
        scope: "world",
        config: true,
        type: Number,
		range: {
			min: 25,     // нижняя граница
			max: 33,    // верхняя граница
			step: 1     // шаг
		},
		default: 33,
        requiresReload: true
    });
});