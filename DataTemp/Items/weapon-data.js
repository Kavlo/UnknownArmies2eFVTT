const fields = foundry.data.fields;

export class MeleeWeaponDataModel extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {

            name: new fields.StringField({
                initial: ""
            }),

            big: new fields.BooleanField({
                initial: false
            }),

            sharp: new fields.BooleanField({
                initial: false
            }),

            heavy: new fields.BooleanField({
                initial: false
            }),

            damage: new fields.NumberField({
                initial: 0,
                integer: true
            }),

            equiped: new fields.BooleanField({
                initial: false
            })
        };
    }
}

export class FireArmWeaponDataModel extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            name: new fields.StringField({
                initial: ""
            }),

            caliber: new fields.StringField({
                initial: ""
            }),

            type: new fields.StringField({
                initial: ""
            }),

            magazineCurrent: new fields.NumberField({
                initial: 0,
                integer: true
            }),

            magazineMax: new fields.NumberField({
                initial: 0,
                integer: true
            }),

            AllMagazines: new fields.NumberField({
                initial: 3,
                integer: true
            }),

            damage: new fields.NumberField({
                initial: 0,
                integer: true
            }),

            equiped: new fields.BooleanField({
                initial: false
            })
        };
    }
}