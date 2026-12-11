export async function ObsessionBoxDialog(DiceVal) {
	
    let tens = Math.floor(DiceVal / 10);
    let units = DiceVal % 10;

    const firstChoice = DiceVal;
    const secondChoice = tens+10*units;

    const content = await renderTemplate("./systems/unknownarmies2e/templates/obsession-box.hbs");

    return new Promise((resolve) => {
        new Dialog({
            title: game.i18n.localize("UA.ObsessionW"),
            content: content,
            buttons: {
                firstChoice: {
                    label: `${firstChoice}`,
                    callback: () => resolve({
                        value: firstChoice,
                        tens: tens,
                        units: units
                    })
                },
                secondChoice: {
                    label: `${secondChoice}`,
                    callback: () => resolve({
                        value: secondChoice,
                        tens: units,
                        units: tens
                    })
                }
            },
            close: () => resolve(null)
        }).render(true);
    });
}