const fields = foundry.data.fields;

export class SkillDataModel extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            characteristics: new fields.StringField({
            initial: ""
            }),

            value: new fields.NumberField({
            initial: 0,
            integer: true
            }),

            subtype: new fields.StringField({
            initial: "Other"
            }),

            obsession: new fields.BooleanField({
            initial: false
            })
        };
    }
}