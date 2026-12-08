const fields = foundry.data.fields;

export class RitualDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {

      name: new fields.StringField({
        initial: ""
      }),

      description: new fields.StringField({
        initial: ""
      }),

      powerLevel: new fields.StringField({
        initial: ""
      }),

      charges: new fields.NumberField({
        initial: 0,
        integer: true
      })
    };
  }
}