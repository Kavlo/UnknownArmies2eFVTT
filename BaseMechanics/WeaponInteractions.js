export async function UpdateMagazine(Weapon, curMag, NewAmmo) {
    
	const Magazines = Weapon.getFlag("unknownarmies2e", "magazinesInfo");
	Magazines[curMag].Ammo = NewAmmo;

	let NewFullness = NewAmmo / Weapon.system.magazineMax;
	if (NewFullness != 0) NewFullness = (Math.floor(NewFullness / 0.25) + 1) * 25;
	if (NewFullness > 100) NewFullness = 100;
	Magazines[curMag].Fullness = NewFullness;

	console.log("Предел обоймы = ",  Weapon.system.magazineMax, "; Текущее число патронов = ", NewAmmo, "; Процент заполнения = ", NewFullness);

	await Weapon.update({
		"flags.unknownarmies2e.magazinesInfo": Magazines
	});
}

export async function EquipedMagazineUpdate (Weapon, WeaponType, curMag) {
	const currentMagazines = Weapon.getFlag("unknownarmies2e", "magazinesInfo");
	await Weapon.update({"system.magazineCurrent": currentMagazines[curMag].Ammo});
	if (WeaponType == "Shotgun") await Weapon.update({"system.magazineMax": currentMagazines[curMag].AmmoMax});
}

export async function ShotGunMagazinesCreate(gun) {
    const currentMagazines = gun.getFlag("unknownarmies2e", "magazinesInfo");
	
	const newMag = { id: 0, Ammo: 0, AmmoMax: 0, Fullness: 100, Equipped: true};
	currentMagazines.push(newMag);
    const newMag2 = { id: 1, Ammo: 0, AmmoMax: 0, Fullness: 100, Equipped: false};
	currentMagazines.push(newMag2);
	const NewRow =1;

	await gun.update({
		"flags.unknownarmies2e.magazineRows": NewRow,
		"flags.unknownarmies2e.magazinesQuant": 2,
		"flags.unknownarmies2e.magazineChosen": 0,
		"flags.unknownarmies2e.magazinesInfo": currentMagazines
	});
}

export async function UpdateShotgunMag(Weapon, MagNumber, NewAmmoCur, NewAmmoMax) {
    const Magazines = Weapon.getFlag("unknownarmies2e", "magazinesInfo");
    Magazines[MagNumber].Ammo = NewAmmoCur;
    Magazines[MagNumber].AmmoMax = NewAmmoMax;
	let NewFullness;

	if (MagNumber == 0) {
		NewFullness = NewAmmoCur / NewAmmoMax;
		if (NewFullness != 0) NewFullness = (Math.floor(NewFullness / 0.25) + 1) * 25;
		if (NewFullness > 100) NewFullness = 100;
		Magazines[MagNumber].Fullness = NewFullness;
	}
	else
	{
		NewFullness = NewAmmoCur / NewAmmoMax;
		if (NewFullness != 0) NewFullness = (Math.floor(NewFullness * 100 / 16)*16 + 4);
		if (NewFullness > 100) NewFullness = 100;
		if(NewFullness == 4) NewFullness = 20;
		Magazines[MagNumber].Fullness = NewFullness;
	}

    console.log("Предел обоймы = ",  NewAmmoMax, "; Текущее число патронов = ", NewAmmoCur, "; Процент заполнения = ", NewFullness);

    await Weapon.update({
        "flags.unknownarmies2e.magazinesInfo": Magazines
    });
}