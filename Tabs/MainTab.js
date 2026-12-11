import { SomethingRoll } from "../dialog-boxes/RollDialog.js";
import { HPratio } from "../BaseMechanics/DamageControl.js";

export function activateMainTab(sheet, html) {
	
	html.find(".HpAndArmor input[type='number']").on("mousedown", ev => onHpConfirm(sheet, ev));
	html.find(".stress-box").on("click", ev => onStressClick(sheet, ev));
	html.find(".skill_subtype_icon").on("click", ev => onSkillSubTypeChange(sheet, ev));
	html.find(".skill_special_icon").on("click", ev => onSkillObsessionChange(sheet, ev));
	html.find(".add-skill").on("click", ev => onAddSkill(sheet, ev));
	html.find(".BaseCharacteristicsInput").on("click", ev => onCharacteristicRoll(sheet, ev));
	html.find(".skill").on("click", ev => onSkillRoll(sheet, ev));
}

async function onHpConfirm(sheet, event) {
	if (!event.shiftKey) return;
	const actor = sheet.actor;
	const NewHp = actor.system.maxhp;
	await actor.update({
		"system.hp": NewHp
	});
	ui.notifications.info(game.i18n.localize("UA.MainTab.UInotif1"));
	HPratio(actor);
}

async function onStressClick(sheet, event) {

	const box = event.currentTarget;
	const track = box.closest(".stress-track");
	const path = track.dataset.path;
	const value = Number(box.dataset.value);
	const current = foundry.utils.getProperty(sheet.actor, path);
	let newValue = value;

	if (current === value) {
		newValue = value - 1;
	}

	await sheet.actor.update({
		[path]: newValue
	});
}

async function onSkillSubTypeChange(sheet, event) {
	if (event.shiftKey) return;
	event.preventDefault();
	event.stopPropagation();
	console.log("icon click");

	const actor = sheet.actor;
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

async function onSkillObsessionChange(sheet, event) {
	if (event.shiftKey) return;
	event.preventDefault();
	event.stopPropagation();
	console.log("icon click");

	const actor = sheet.actor;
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

async function onAddSkill(sheet, event) {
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
	const created = await sheet.actor.createEmbeddedDocuments("Item", itemData);
}

async function onCharacteristicRoll(sheet, event) {
	console.log("CLICK DETECTED", event);
	if (!event.shiftKey) return;

	event.preventDefault();
	const item = event.currentTarget.dataset.type;

	let token = sheet.token;
	if (token == null) token = sheet.actor.getActiveTokens()[0];
	await SomethingRoll(token, sheet.actor, item, true);
}

async function onSkillRoll(sheet, event) {
	console.log("CLICK DETECTED", event);
	if (!event.shiftKey) return;

	event.preventDefault();

	const itemId = event.currentTarget.dataset.itemId;
	const item = sheet.actor.items.get(itemId);
		
	let token = sheet.token;
	if (token == null) token = sheet.actor.getActiveTokens()[0];
	sheet.close();
	await SomethingRoll(token, sheet.actor, item, false);
}