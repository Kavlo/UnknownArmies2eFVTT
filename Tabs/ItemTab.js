import { ShotGunMagazinesCreate,
		 UpdateMagazine,
		 EquipedMagazineUpdate,
		 UpdateShotgunMag } from "../BaseMechanics/WeaponInteractions.js";

export function activateItemTab(sheet, html) {
	html.find(".melee, .firearm").on("click", ev => onEquipWeapon(sheet, ev));

	html.find(".add-melee").on("click", ev => onAddMelee(sheet, ev));
	html.find(".melee input[type='checkbox']").on("change", ev => onMeleeChanged(sheet, ev));

	html.find(".add-firearm").on("click", ev => onAddFirearm(sheet, ev));
	html.find(".add-magazine").on("click", ev => onAddFirearmMagazine(sheet, ev));
	html.find(".magazine-image").on("click", ev => onSelectMagazine(sheet, ev));
	html.find(".ReloadMag").on("click", ev => onReloadMagazine(sheet, ev));
	html.find(".ReloadAll").on("click", ev => onReloadAllMagazine(sheet, ev));
	html.find('input[name$=".system.magazineCurrent"]').on("change", ev => onUpdateMagazineBullets(sheet, ev));
	html.find('input[name$=".system.magazineMax"]').on("change", ev => onUpdateMagazineBulletsMax(sheet, ev));
	html.find(".magazine-image").on("contextmenu", ev => onDeleteMagazine(sheet, ev));

	html.find(".add-artifact").on("click", ev => onAddArtifact(sheet, ev));
}

async function onEquipWeapon(sheet, event) {
	console.log("CLICK DETECTED", event);
	if (!event.shiftKey) return;
	
	const itemId = event.currentTarget.dataset.itemId;
	const item = sheet.actor.items.get(itemId);

	let olditemId;
	if (item.type == "meleeweapon") {
		olditemId = sheet.actor.system.equipedWeapon.handtohand;
	}
	else{
		olditemId = sheet.actor.system.equipedWeapon.gun;
	}
	const olditem = sheet.actor.items.get(olditemId);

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
		await sheet.actor.update({
			"system.equipedWeapon.handtohand": NewId
		});
	}
	else {
		await sheet.actor.update({
			"system.equipedWeapon.gun": NewId
		});
	}


	await item.update({
		"system.equiped": equiped
	});

	if ((olditemId != "") && (olditem != null)) {
		await olditem.update({
			"system.equiped": Unequiped
		});
	}
}

async function onAddMelee(sheet, event) {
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
	const created = await sheet.actor.createEmbeddedDocuments("Item", itemData);
}

async function onMeleeChanged(sheet, event) {

	let C1 = 0;
	let C2 = 0;
	let C3 = 0;

	const meleeElement = event.currentTarget.closest(".melee");

	const itemId = meleeElement.dataset.itemId;

	const item = sheet.actor.items.get(itemId);

	const big = meleeElement.querySelector("#toggle-big").checked;

	const sharp = meleeElement.querySelector("#toggle-sharp").checked;

	const heavy = meleeElement.querySelector("#toggle-heavy").checked;

	const NewDam = (big ? 3 : 0) + (sharp ? 3 : 0) + (heavy ? 3 : 0);

	await item.update({
		"system.damage": NewDam
	});
}

async function onAddFirearm(sheet, event) {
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
	const created = await sheet.actor.createEmbeddedDocuments("Item", itemData);
	const gun = sheet.actor.items.get(created[0].id);

	await gun.setFlag("unknownarmies2e", "WeaponType", "");
	await gun.setFlag("unknownarmies2e", "magazineRows", 1);
	await gun.setFlag("unknownarmies2e", "magazineChosen", null);
	await gun.setFlag("unknownarmies2e", "magazinesQuant", null);
	await gun.setFlag("unknownarmies2e", "magazinesInfo", []);
}

async function onAddFirearmMagazine(sheet, event) {

	const id = event.target.name;
	const gun = sheet.actor.items.get(id);
	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	if (FireArmWeaponType == "Shotgun") return;

	const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
	let MagQuant = gun.getFlag("unknownarmies2e", "magazinesQuant");
	if ((gun.system.caliber === "")||(gun.system.type === "")||(gun.system.magazineCurrent == 0)||(gun.system.magazineMax == 0)||(gun.system.damage == 0)) {
		ui.notifications.error(game.i18n.localize("UA.ItemTab.UInotif1"));
	}
	else {
		let newMag;
		if (MagQuant == 0) newMag = { id: MagQuant, Ammo: gun.system.magazineMax, Fullness: 100, Equipped: true};
		else newMag = { id: MagQuant, Ammo: gun.system.magazineMax, Fullness: 100, Equipped: false};
		currentMagazines.push(newMag);

		const NewRow = Math.floor((MagQuant + 1)/8) + 1;
		MagQuant = MagQuant + 1;

		await gun.update({
			"flags.unknownarmies2e.magazineRows": NewRow,
			"flags.unknownarmies2e.magazinesQuant": MagQuant,
			"flags.unknownarmies2e.magazinesInfo": currentMagazines
		});
	}
}

async function onSelectMagazine(sheet, event) {

	const magazineImage = event.currentTarget;
	const $magazineImage = $(magazineImage);

	const firearmId = $magazineImage.closest(".firearmMain").attr("data-item-id");
	const gun = sheet.actor.items.get(firearmId);

	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");

	const prevMag = gun.getFlag("unknownarmies2e", "magazineChosen");
	
	// Вытаскиваем прошлый магазин
	console.log(prevMag);
	console.log(prevMag != null);
	if (prevMag != null) currentMagazines[prevMag].Equipped = false;

	if (prevMag == Number(magazineImage.name)) {
		await gun.update({
			"flags.unknownarmies2e.magazineChosen": null,
			"flags.unknownarmies2e.magazinesInfo": currentMagazines,
			"system.magazineCurrent": null
		});
	}
	else {
		if (FireArmWeaponType != "Shotgun") {

			// Выделяем нажатый магазин
			console.log(currentMagazines);
			currentMagazines[Number(magazineImage.name)].Equipped = true;

			await gun.update({
				"flags.unknownarmies2e.magazineChosen": Number(magazineImage.name),
				"flags.unknownarmies2e.magazinesInfo": currentMagazines,
				"system.magazineCurrent": currentMagazines[Number(magazineImage.name)].Ammo
			});
		}
		else {

			// Выделяем нажатый магазин
			console.log(currentMagazines);
			if (Number(magazineImage.name) != 1) {
				currentMagazines[Number(magazineImage.name)].Equipped = true;
				await gun.update({
					"flags.unknownarmies2e.magazineChosen": 0
				})
			}
			else {
				await gun.update({
					"flags.unknownarmies2e.magazineChosen": null
				})
			}

			await gun.update({
				"flags.unknownarmies2e.magazinesInfo": currentMagazines,
				"system.magazineCurrent": currentMagazines[magazineImage.name].Ammo,
				"system.magazineMax": currentMagazines[magazineImage.name].AmmoMax
			});
		}
	}
}

async function onReloadMagazine(sheet, event) {
	
	const id = event.target.name;
	const gun = sheet.actor.items.get(id);
	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");
	
	if (FireArmWeaponType != "Shotgun") {
		if (gun.system.magazineCurrent != null) {
			const MagQuant = gun.getFlag("unknownarmies2e", "magazinesQuant");
			if (MagQuant > 0) UpdateMagazine(gun, CurMag, gun.system.magazineMax);
			EquipedMagazineUpdate(gun, FireArmWeaponType, CurMag);
		}
	}
	else {
		if (gun.system.magazineCurrent != null) {
			let ShotgunMag;
			if (CurMag == null) ShotgunMag = 1;
			else ShotgunMag = CurMag;
			UpdateShotgunMag(gun, ShotgunMag, gun.system.magazineMax, gun.system.magazineMax);
			EquipedMagazineUpdate(gun, FireArmWeaponType, ShotgunMag);
		}
	}
}

async function onReloadAllMagazine(sheet, event) {
	
	const id = event.target.name;
	const gun = sheet.actor.items.get(id);
	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");

	if (FireArmWeaponType != "Shotgun") {

		const MagQuant = gun.getFlag("unknownarmies2e", "magazinesQuant");
		if (MagQuant > 0) {
			for (let i = 0; i < MagQuant; i++) {
				UpdateMagazine(gun, i, gun.system.magazineMax);
			}
		}
		EquipedMagazineUpdate(gun, FireArmWeaponType, CurMag);
	}
	else {
		const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
		UpdateShotgunMag(gun, 0, currentMagazines[0].AmmoMax, currentMagazines[0].AmmoMax);
		UpdateShotgunMag(gun, 1, currentMagazines[1].AmmoMax, currentMagazines[1].AmmoMax);
		if(gun.system.magazineCurrent != null) {
			let ShotgunMag;
			if (CurMag == null) ShotgunMag = 1;
			else ShotgunMag = CurMag;
			EquipedMagazineUpdate(gun, FireArmWeaponType, ShotgunMag);
		}
	}
}

async function onUpdateMagazineBullets(sheet, event) {
	
	const firearmElement = event.currentTarget.closest(".firearm");
	const id = firearmElement.dataset.itemId;
	const gun = sheet.actor.items.get(id);
	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");
	
	if (FireArmWeaponType != "Shotgun") {
		console.log(CurMag);
		console.log(CurMag != null);
		if (CurMag != null) UpdateMagazine(gun, CurMag, event.currentTarget.value);
	}
	else {
		let ShotgunMag;
		if (CurMag == null) ShotgunMag = 1;
		else ShotgunMag = CurMag;
		UpdateShotgunMag(gun, ShotgunMag, event.currentTarget.value, gun.system.magazineMax);
	}
}

async function onUpdateMagazineBulletsMax(sheet, event) {
	
	const firearmElement = event.currentTarget.closest(".firearm");
	const id = firearmElement.dataset.itemId;
	const gun = sheet.actor.items.get(id);
	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");
	
	if (FireArmWeaponType != "Shotgun") {
		await gun.update({"system.magazineMax": event.currentTarget.value});
		if (CurMag != null) UpdateMagazine(gun, CurMag, gun.system.magazineCurrent);
	}
	else {
		let ShotgunMag;
		if (CurMag == null) ShotgunMag = 1;
		else ShotgunMag = CurMag;
		UpdateShotgunMag(gun, ShotgunMag, gun.system.magazineCurrent, event.currentTarget.value);
	}
}

async function onDeleteMagazine(sheet, event) {
	if (!event.shiftKey) return;

	const magazineImage = event.currentTarget;
	const $magazineImage = $(magazineImage);

	const firearmId = $magazineImage.closest(".firearmMain").attr("data-item-id");
	const gun = sheet.actor.items.get(firearmId);
	const FireArmWeaponType = gun.getFlag("unknownarmies2e", "WeaponType");
	
	if (FireArmWeaponType != "Shotgun") {
		const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
		const CurMag = gun.getFlag("unknownarmies2e", "magazineChosen");
		let MagQuant = gun.getFlag("unknownarmies2e", "magazinesQuant");

		currentMagazines.splice(Number(magazineImage.name), 1);
		MagQuant = MagQuant - 1;

		if (MagQuant != 0) {
			let EquipeZeroMag = false;
			if (Number(magazineImage.name) == CurMag) EquipeZeroMag = true;

			for (let i = 0; i < currentMagazines.length; i++){
				currentMagazines[i].id = i;
			}
		
			await gun.update({
				"flags.unknownarmies2e.magazinesInfo": currentMagazines,
				"flags.unknownarmies2e.magazinesQuant": MagQuant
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
		else {
			await gun.update({
				"flags.unknownarmies2e.magazineChosen": null,
				"flags.unknownarmies2e.magazinesInfo": currentMagazines,
				"flags.unknownarmies2e.magazinesQuant": 0,
				"system.magazineCurrent": gun.system.magazineMax
			});
		}
	}
}

async function onAddArtifact(sheet, event) {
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
	const created = await sheet.actor.createEmbeddedDocuments("Item", itemData);
}

let weaponCaliberOptions = null;

async function loadWeaponCaliberOptions() {
    if (weaponCaliberOptions) {
        return weaponCaliberOptions;
    }

    const response = await fetch(
        "systems/unknownarmies2e/DataTemp/Items/WeaponCaliber.json"
    );

    if (!response.ok) {
        throw new Error(game.i18n.localize("UA.MainTab.UInotif2"));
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

export async function initCaliberAutocomplete(sheet, html) {
	let options;

	try {
		options = await loadWeaponCaliberOptions();
	} catch (error) {
		console.error("Ошибка загрузки калибров:", error);
		ui.notifications.error(game.i18n.localize("UA.MainTab.UInotif3"));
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

					const gun = sheet.actor.items.get(itemId);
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