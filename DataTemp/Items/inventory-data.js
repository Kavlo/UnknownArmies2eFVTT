const fields = foundry.data.fields;

export class InventoryDataModel extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {

            name: new fields.StringField({
            initial: ""
            }),

            quantity: new fields.NumberField({
            initial: 0,
            integer: true
            })
        };
    }
}