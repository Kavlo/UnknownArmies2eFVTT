const fields = foundry.data.fields;

export class CharacterDataModel extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {

            Biography: new fields.SchemaField({
                Personality: new fields.StringField({
                    initial: ""
                }),

                TriggerEvent: new fields.StringField({
                    initial: ""
                }),

                Notes: new fields.StringField({
                    initial: ""
                })
            }),

            SchoolArchetype: new fields.StringField({
                initial: ""
            }),

            Obsession: new fields.StringField({
                initial: ""
            }),

            Taboo: new fields.StringField({
                initial: ""
            }),

            hp: new fields.NumberField({
                initial: 0,
                integer: true
            }),

            maxhp: new fields.NumberField({
                initial: 0,
                integer: true
            }),

            obsessedSkill: new fields.StringField({
                initial: ""
            }),

            equipedWeapon: new fields.SchemaField({
                handtohand: new fields.StringField({
                    initial: ""
                }),

                gun: new fields.StringField({
                    initial: ""
                })
            }),

            equipedArmor: new fields.SchemaField({
                vest: new fields.BooleanField({
                    initial: false
                }),

                helmet: new fields.BooleanField({
                    initial: false
                })
            }),

            Stimulus: new fields.SchemaField({
                Rage: new fields.StringField({
                    initial: ""
                }),

                Fear: new fields.StringField({
                    initial: ""
                }),

                Noble: new fields.StringField({
                    initial: ""
                })
            }),

            MainCharacteristics: new fields.SchemaField({

                body: new fields.NumberField({
                    initial: 55,
                    integer: true
                }),

                speed: new fields.NumberField({
                    initial: 55,
                    integer: true
                }),

                mind: new fields.NumberField({
                    initial: 55,
                    integer: true
                }),

                soul: new fields.NumberField({
                    initial: 55,
                    integer: true
                })
            }),

            Madness: new fields.SchemaField({

                Violence: new fields.SchemaField({
                    Hardened: new fields.NumberField({
                        initial: 0,
                        integer: true
                    }),

                    Failed: new fields.NumberField({
                        initial: 0,
                        integer: true
                    })
                }),

                Unnatural: new fields.SchemaField({
                    Hardened: new fields.NumberField({
                        initial: 0,
                        integer: true
                    }),

                    Failed: new fields.NumberField({
                        initial: 0,
                        integer: true
                    })
                }),

                Helpness: new fields.SchemaField({
                    Hardened: new fields.NumberField({
                        initial: 0,
                        integer: true
                    }),

                    Failed: new fields.NumberField({
                        initial: 0,
                        integer: true
                    })
                }),

                Isolation: new fields.SchemaField({
                    Hardened: new fields.NumberField({
                        initial: 0,
                        integer: true
                    }),

                    Failed: new fields.NumberField({
                        initial: 0,
                        integer: true
                    })
                }),

                Self: new fields.SchemaField({
                    Hardened: new fields.NumberField({
                        initial: 0,
                        integer: true
                    }),

                    Failed: new fields.NumberField({
                        initial: 0,
                        integer: true
                    })
                })
            }),

            MagickCharges: new fields.SchemaField({
                minor: new fields.NumberField({
                    initial: 0
                }),

                significant: new fields.NumberField({
                    initial: 0
                }),

                major: new fields.NumberField({
                    initial: 0
                }),
            })
        };
    }
}