export async function ChooseDialog(Title, FirstChoice, SecondChoice) {

    const content = await renderTemplate("./systems/unknownarmies2e/templates/choose-box.hbs");

    return new Promise((resolve) => {
        new Dialog({
            title: Title,
            content: content,
            buttons: {
                firstChoice: {
                    label: FirstChoice,
                    callback: () => resolve({
                        value: true
                    })
                },
                secondChoice: {
                    label: SecondChoice,
                    callback: () => resolve({
                        value: false
                    })
                }
            },
            close: () => resolve({value: false})
        }).render(true);
    });
}