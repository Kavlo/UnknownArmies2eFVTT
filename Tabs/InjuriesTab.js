import { SomethingRoll } from "./dialog-boxes/RollDialog.js";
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

import { ApplyHealDamage,
		 ShotGunMagazinesCreate,
		 UpdateMagazine,
		 UpdateShotgunMag } from "./BaseMechanics/DamageControl.js";

//Потом убрать надо
import { createRollContext } from "./BaseMechanics/Roll.js"
import { InitiativeRoll } from "./dialog-boxes/InitiativeRollDialog.js";
//import { ChooseDialog } from "./dialog-boxes/ChooseDialog.js";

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
			name: "Атлетика",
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
			name: "Драка",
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
			name: "Увороты",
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
			name: "Вождение",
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
			name: "Инициатива",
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
			name: "Общее образование",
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
			name: "Внимание",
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
			name: "Скрытность",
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
			name: "Харизма",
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
			name: "Ложъ",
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

let weaponCaliberOptions = null;

async function loadWeaponCaliberOptions() {
    if (weaponCaliberOptions) {
        return weaponCaliberOptions;
    }

    const response = await fetch(
        "systems/unknownarmies2e/DataTemp/Items/WeaponCaliber.json"
    );

    if (!response.ok) {
        throw new Error("Не удалось загрузить WeaponCaliber.json");
    }

    const data = await response.json();

    weaponCaliberOptions = Object.entries(data).flatMap(
        ([category, weapons]) =>
            weapons.map(weapon => ({
                ...weapon,
                category
            }))
    );

    return weaponCaliberOptions;
}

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
		if (Athletic.length !== 0) data.MoveMent = Athletic[0].system.value / 6;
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

		return data;
	}

	async _updateObject(event, formData) {

		// Сначала обновим самого актёра
		await super._updateObject(event, formData);

		// Превращаем formData в нормальный объект
		const data = foundry.utils.expandObject(formData);;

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

		html.find(".HpAndArmor input[type='number']").on("mousedown", this._onHpConfirm.bind(this));

		html.find(".skill").on("click", this._onSkillRoll.bind(this));
		html.find(".skill_subtype_icon").on("click", this._onSkillSubTypeChange.bind(this));
		html.find(".skill_special_icon").on("click", this._onSkillObsessionChange.bind(this));

		html.find(".add-skill").on("click", this._onAddSkill.bind(this));

		html.find(".add-melee").on("click", this._onAddMelee.bind(this));
		html.find(".add-firearm").on("click", this._onAddFirearm.bind(this));
		html.find(".add-magazine").on("click", this._onAddFirearmMagazine.bind(this));
		html.find(".ReloadMag").on("click", this._onReloadMagazine.bind(this));
		html.find(".ReloadAll").on("click", this._onReloadAllMagazine.bind(this));
		html.find(".add-artifact").on("click", this._onAddArtifact.bind(this));

		html.find(".melee input[type='checkbox']").change(this._onMeleeChanged.bind(this));

		html.find(".melee, .firearm").on("click", this._onEquipWeapon.bind(this));

		html.find(".magazine-image").on("click", this._onSelectMagazine.bind(this));

		html.find(".melee, .firearm, .artifact, .inventoryItem, .skill").on("contextmenu", this._onDeleteItem.bind(this));

		html.find('input[name$=".system.magazineCurrent"]').on("change", this._onUpdateMagazineBullets.bind(this));
		html.find('input[name$=".system.magazineMax"]').on("change", this._onUpdateMagazineBulletsMax.bind(this));

		html.find(".magazine-image").on("contextmenu", this._onDeleteMagazine.bind(this));

		html.find(".BaseCharacteristicsInput").on("click", this._onCharacteristicRoll.bind(this));

		const updateColor = () => {
            const option = select.options[select.selectedIndex];
            select.style.backgroundColor = option.style.backgroundColor;
        };

		html.find(".stress-box").on("click", this._onStressClick.bind(this));

		this._initCaliberAutocomplete(html);
	}

	async _onStressClick(event) {

		const box = event.currentTarget;

		const track = box.closest(".stress-track");

		const path = track.dataset.path;

		const value = Number(box.dataset.value);

		const current = foundry.utils.getProperty(this.actor, path);

		let newValue = value;

		if (current === value) {
			newValue = value - 1;
		}

		await this.actor.update({
			[path]: newValue
		});
	}

	async _onHpConfirm(event) {
		if (!event.shiftKey) return;
		const actor = this.actor;
		const NewHp = actor.system.maxhp;
		await actor.update({
			"system.hp": NewHp
		});
		ui.notifications.info("Очки здоровья подтверждены");
	}

	async _onAddSkill(event) {
		event.preventDefault();

		const itemData = [
			{
				name: "_",
				type: "skill",
				system: {
				characteristics: "body",
				value: 0,
				subtype: "Other"
				}
			},
			{
				name: "_",
				type: "skill",
				system: {
				characteristics: "speed",
				value: 0,
				subtype: "Other"
				}
			},
			{
				name: "_",
				type: "skill",
				system: {
				characteristics: "mind",
				value: 0,
				subtype: "Other"
				}
			},
			{
				name: "_",
				type: "skill",
				system: {
				characteristics: "soul",
				value: 0,
				subtype: "Other"
				}
			}
		];
		const created = await this.actor.createEmbeddedDocuments("Item", itemData);
	}

	async _onAddMelee(event) {
		event.preventDefault();

		const itemData = [
			{
				name: "equipment",
				type: "meleeweapon",
				system: {
					name: "",
					big: false,
					sharp: false,
					heavy: false,
					damage: 0,
					equiped: false
				}
			}
		];
		const created = await this.actor.createEmbeddedDocuments("Item", itemData);
	}

	async _onAddFirearm(event) {
		event.preventDefault();

		const itemData = [
			{
				name: "equipment",
				type: "firearmweapon",
				system: {
					name: "",
					caliber: "",
					magazineCurrent: 0,
					magazineMax: 0,
					damage: 0,
					equiped: false
				}
			}
		];
		const created = await this.actor.createEmbeddedDocuments("Item", itemData);
		const gun = this.actor.items.get(created[0].id);

		await gun.setFlag("unknownarmies2e", "WeaponType", "");
		await gun.setFlag("unknownarmies2e", "magazineRows", 1);
		await gun.setFlag("unknownarmies2e", "magazineChosen", 0);
		await gun.setFlag("unknownarmies2e", "magazinesInfo", []);
	}

	async _onUpdateMagazineBullets(event) {
		const firearmElement = event.currentTarget.closest(".firearm");
		const id = firearmElement.dataset.itemId;

		const gun = this.actor.items.get(id);

		const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
		if (FireArmWeaponType != "Shotgun") UpdateMagazine(gun, event.currentTarget.value);
		else {
			UpdateShotgunMag(gun, , event.currentTarget.value, gun.system.magazineMax)
		}
	}

	async _onUpdateMagazineBulletsMax(event) {
		const firearmElement = event.currentTarget.closest(".firearm");
		const id = firearmElement.dataset.itemId;

		const gun = this.actor.items.get(id);
		await gun.update({"system.magazineMax": event.currentTarget.value});
		UpdateMagazine(gun, gun.system.magazineCurrent);
		UpdateShotgunMag
	}

	async _onAddFirearmMagazine(event) {

		const id = event.target.name;
		const gun = this.actor.items.get(id);

		const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
		const MagQuant = currentMagazines.length;

		if ((gun.system.caliber === "")||(gun.system.type === "")||(gun.system.magazineCurrent == 0)||(gun.system.magazineMax == 0)||(gun.system.damage == 0)) {
			ui.notifications.error("Введите все параметры оружия");
		}
		else {
			const newMag = { id: MagQuant, Ammo: gun.system.magazineMax, Fullness: 100, Equipped: false};
			currentMagazines.push(newMag);

			const NewRow = Math.floor((MagQuant + 1)/8) + 1;

			await gun.update({
				"flags.unknownarmies2e.magazineRows": NewRow,
				"flags.unknownarmies2e.magazinesInfo": currentMagazines
			});
		}
	}

	async _onReloadMagazine(event) {
		const id = event.target.name;
		const gun = this.actor.items.get(id);

		const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
		if (FireArmWeaponType != "Shotgun") {

			const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
			const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");

			const MagQuant = currentMagazines.length;
			if (MagQuant > 0) {

				currentMagazines[CurMag].Ammo = gun.system.magazineMax;
				currentMagazines[CurMag].Fullness = 100;
		

				await gun.update({
					"flags.unknownarmies2e.magazinesInfo": currentMagazines
				});
			}
		}
	}

	async _onReloadAllMagazine(event) {
		const id = event.target.name;
		const gun = this.actor.items.get(id);

		const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
		if (FireArmWeaponType != "Shotgun") {

			const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
			const MagQuant = currentMagazines.length;
			if (MagQuant > 0) {
				for (let i = 0; i < MagQuant; i++) {
					currentMagazines[i].Ammo = gun.system.magazineMax;
					currentMagazines[i].Fullness = 100;
				}

				await gun.update({
					"flags.unknownarmies2e.magazinesInfo": currentMagazines
				});
			}
		}
	}

	async _onSelectMagazine(event) {

		const magazineImage = event.currentTarget;
		const $magazineImage = $(magazineImage);

		const firearmId = $magazineImage.closest(".firearmMain").attr("data-item-id");
		const gun = this.actor.items.get(firearmId);

		const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
		const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");

		if (FireArmWeaponType != "Shotgun") {

			// Вытаскиваем прошлый магазин
			const prevMag = gun.getFlag("unknownarmies2e", "magazineChosen");
			currentMagazines[prevMag].Equipped = false;

			// Выделяем нажатый магазин
			//$magazineImage.addClass("selected");
			console.log(currentMagazines);
			currentMagazines[Number(magazineImage.name)].Equipped = true;

			await gun.update({
				"flags.unknownarmies2e.magazineChosen": Number(magazineImage.name),
				"flags.unknownarmies2e.magazinesInfo": currentMagazines,
				"system.magazineCurrent": currentMagazines[Number(magazineImage.name)].Ammo
			});
		}
		else {
			console.log(Number(magazineImage.name));
			await gun.update({
				"system.magazineCurrent": currentMagazines[magazineImage.name].Ammo,
				"system.magazineMax": currentMagazines[magazineImage.name].AmmoMax
			});
		}
	}

	async _onAddArtifact(event) {
		event.preventDefault();

		const itemData = [
			{
				name: "equipment",
				type: "artifact",
				system: {
					name: "",
					powerLevel: "",
					charges: 0
				}
			}
		];
		const created = await this.actor.createEmbeddedDocuments("Item", itemData);
	}

	async _onDeleteItem(event) {
		if (!event.shiftKey) return;
		const itemId = event.currentTarget.dataset.itemId;
		const item = this.actor.items.get(itemId);
		await item.delete();
	}

	async _onDeleteMagazine(event) {
		if (!event.shiftKey) return;

		const magazineImage = event.currentTarget;
		const $magazineImage = $(magazineImage);

		const firearmId = $magazineImage.closest(".firearmMain").attr("data-item-id");
		const gun = this.actor.items.get(firearmId);
		const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
		const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");

		currentMagazines.splice(Number(magazineImage.name), 1);

		let EquipeZeroMag = false;
		if (Number(magazineImage.name) == CurMag) EquipeZeroMag = true;

		for (let i = 0; i < currentMagazines.length; i++){
			currentMagazines[i].id = i;
		}
		
		await gun.update({
			"flags.unknownarmies2e.magazinesInfo": currentMagazines,
		});	

		if (EquipeZeroMag == true) { 
			currentMagazines[0].Equipped = true;

			await gun.update({
				"flags.unknownarmies2e.magazineChosen": 0,
				"flags.unknownarmies2e.magazinesInfo": currentMagazines,
				"system.magazineCurrent": currentMagazines[0].Ammo
			});
		}
	}

	async _onSkillSubTypeChange(event) {
		if (event.shiftKey) return;
		event.preventDefault();
		event.stopPropagation();
		console.log("icon click");

		const actor = this.actor;
		const skillElement = event.currentTarget.closest(".skill");
		const itemId = skillElement.dataset.itemId;
		const item = actor.items.get(itemId);
		const SkillSubType = item.system.subtype;

		let newSubtype;

		switch(SkillSubType) {

			case "Other":
				newSubtype = "Fight";
				break;

			case "Fight":
				newSubtype = "Initiative";
				break;

			case "Initiative":
				newSubtype = "Athletic";
				break;

			case "Athletic":
				newSubtype = "Dodge";
				break;

			case "Dodge":
				newSubtype = "Heal";
				break;

			case "Heal":
				newSubtype = "Magick";
				break;

			default:
				newSubtype = "Other";
				break;
		}

		await item.update({
			"system.subtype": newSubtype
		});
	}

	async _onSkillObsessionChange(event) {
		if (event.shiftKey) return;
		event.preventDefault();
		event.stopPropagation();
		console.log("icon click");

		const actor = this.actor;
		const skillElement = event.currentTarget.closest(".skill");
		const itemId = skillElement.dataset.itemId;
		const item = actor.items.get(itemId);
		const SkillObsession = item.system.obsession;

		const olditemId = actor.system.obsessedSkill;
		const olditem = actor.items.get(olditemId);
		const oldObsession = false;

		let newObsession;
		let obsessedSkillState = "";

		if (SkillObsession){
			newObsession = false;
		} else {
			newObsession = true;
		}

		if (itemId != olditemId) {
			obsessedSkillState = itemId;

			if (olditemId != "") {
				await olditem.update({
					"system.obsession": oldObsession
				});
			}
		}
		 
		await item.update({
			"system.obsession": newObsession
		});

		await actor.update({
			"system.obsessedSkill": obsessedSkillState
		});
	}

	async _onCharacteristicRoll(event) {
		console.log("CLICK DETECTED", event);
		if (!event.shiftKey) return;

		event.preventDefault();
		const item = event.currentTarget.dataset.type;

		let token = this.token;
		if (token == null) token = this.actor.getActiveTokens()[0];
		await SomethingRoll(token, this.actor, item, true);
	}

	async _onSkillRoll(event) {
		console.log("CLICK DETECTED", event);
		if (!event.shiftKey) return;

		event.preventDefault();

		const itemId = event.currentTarget.dataset.itemId;
		const item = this.actor.items.get(itemId);
		
		let token = this.token;
		if (token == null) token = this.actor.getActiveTokens()[0];
		this.close();
		await SomethingRoll(token, this.actor, item, false);
	}

	async _onEquipWeapon(event) {
		console.log("CLICK DETECTED", event);
		if (!event.shiftKey) return;
	
		const itemId = event.currentTarget.dataset.itemId;
		const item = this.actor.items.get(itemId);

		let olditemId;
		if (item.type == "meleeweapon") {
			olditemId = this.actor.system.equipedWeapon.handtohand;
		}
		else{
			olditemId = this.actor.system.equipedWeapon.gun;
		}
		const olditem = this.actor.items.get(olditemId);

		let equiped = item.system.equiped;
		let NewId = "";
		const Unequiped = false;

		if (equiped == false){
			equiped = true;
			NewId = itemId;
		}
		else{
			equiped = false;
		}

		if (item.type == "meleeweapon") {
			await this.actor.update({
				"system.equipedWeapon.handtohand": NewId
			});
		}
		else {
			await this.actor.update({
				"system.equipedWeapon.gun": NewId
			});
		}


		await item.update({
			"system.equiped": equiped
		});

		if (olditemId != "") {
			await olditem.update({
				"system.equiped": Unequiped
			});
		}
	}

	async _onMeleeChanged(event) {

		let C1 = 0;
		let C2 = 0;
		let C3 = 0;

		const meleeElement = event.currentTarget.closest(".melee");

		const itemId = meleeElement.dataset.itemId;

		const item = this.actor.items.get(itemId);

		const big = meleeElement.querySelector("#toggle-big").checked;

		const sharp = meleeElement.querySelector("#toggle-sharp").checked;

		const heavy = meleeElement.querySelector("#toggle-heavy").checked;

		const NewDam = (big ? 3 : 0) + (sharp ? 3 : 0) + (heavy ? 3 : 0);

		await item.update({
			"system.damage": NewDam
		});
	}

	async _initCaliberAutocomplete(html) {
		let options;

		try {
			options = await loadWeaponCaliberOptions();
		} catch (error) {
			console.error("Ошибка загрузки калибров:", error);
			ui.notifications.error("Не удалось загрузить список калибров");
			return;
		}

		let WeaponType = "";
		let itemId;

		html.find(".ua-autocomplete").each((_, element) => {
			const root = $(element);
			const input = root.find(".ua-autocomplete-input");
			const list = root.find(".ua-autocomplete-list");

			// Находим именно то оружие, в котором ввели калибр.
			const firearm = root.closest(".firearm");
			const damageInput = firearm.find(
				'input[name$=".system.damage"]'
			);
			itemId = firearm.data("item-id");

			input.on("input", () => {
				const query = String(input.val() ?? "")
					.trim()
					.toLocaleLowerCase("ru");

				list.empty();

				if (!query) {
					list.hide();
					return;
				}

				const matches = options.filter(weapon =>
					weapon.caliber.toLocaleLowerCase("ru").includes(query)
				)
				.sort((a, b) => {
					const aStarts = a.caliber.toLocaleLowerCase("ru").startsWith(query);
					const bStarts = b.caliber.toLocaleLowerCase("ru").startsWith(query);

					return Number(bStarts) - Number(aStarts);
				})
				.slice(0, 5);

				for (const weapon of matches) {
					$("<div>").addClass("ua-autocomplete-option").text(`${weapon.caliber} (${weapon.category})`).appendTo(list)
					.on("mousedown", async event => {
						event.preventDefault();

						input.val(weapon.caliber);

						console.log(weapon.category);
						WeaponType = weapon.category;
						console.log(WeaponType);
						
						damageInput.val(weapon.damage);
						damageInput.trigger("change");

						input.trigger("change");
						list.empty().hide();

						const gun = this.actor.items.get(itemId);
						await gun.update({"flags.unknownarmies2e.WeaponType": WeaponType});

						if (WeaponType == "Shotgun") ShotGunMagazinesCreate(gun);
					});
				}

				list.toggle(matches.length > 0);
			});

			input.on("blur", () => {
				setTimeout(() => list.empty().hide(), 150);
			});
		});
	}
}

Actors.registerSheet("mysystem", MySystemActorSheet, {
  types: ["character"],
  makeDefault: true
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

					const sasa = await ChooseDialog("Ловить лицом урон или нет?",
										"Продолжать уворачиваться",
										"Хочу что-то другое сделать");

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
    // Нас интересует только смена активного Combatant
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

        return initA - initB;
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