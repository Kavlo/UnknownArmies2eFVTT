const fields = foundry.data.fields;

export class InjuryDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {

      bodypart: new fields.StringField({
        initial: ""
      }),

      heaviness: new fields.StringField({
        initial: ""
      }),

      hploss: new fields.NumberField({
        initial: 0,
        integer: true
      })
    };
  }
}