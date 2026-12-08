export class GMMonitor {

    static window = null;

    static async open() {
        if (!game.user.isGM) return;

        if (this.window && !this.window.closed) {
            this.window.focus();
            return;
        }

        this.window = window.open(
            "",
            "UA2GMMonitor",
            "width=400,height=400,resizable=yes"
        );

        if (!this.window) {
            ui.notifications.error(
                "Не удалось открыть GM Monitor. Разрешите всплывающие окна для Foundry."
            );
            return;
        }

        this.window.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>GM Monitor</title>

                <link rel="stylesheet"
                    href="systems/unknownarmies2e/styles/gm-monitor.css">
            </head>

            <body>
                <div id="content"></div>
            </body>
            </html>
        `);

        this.window.document.close();

        await this.refresh();
    }

    static async refresh() {

        if (!this.window || this.window.closed) return;

        const actors = game.actors
            .filter(actor => actor.hasPlayerOwner)
            .map(actor => ({

                id: actor.id,

                name: actor.name,

                maxhp: actor.system.maxhp,

                hp: actor.system.hp,

                rage: actor.system.Stimulus.Rage,

                fear: actor.system.Stimulus.Fear,

                noble: actor.system.Stimulus.Noble,

                ViolenceH: actor.system.Madness.Violence.Hardened,

                ViolenceF: actor.system.Madness.Violence.Failed,

                UnnaturalH: actor.system.Madness.Unnatural.Hardened,

                UnnaturalF: actor.system.Madness.Unnatural.Failed,

                HelpnessH: actor.system.Madness.Helpness.Hardened,

                HelpnessF: actor.system.Madness.Helpness.Failed,

                IsolationH: actor.system.Madness.Isolation.Hardened,

                IsolationF: actor.system.Madness.Isolation.Failed,

                SelfH: actor.system.Madness.Self.Hardened,

                SelfF: actor.system.Madness.Self.Failed

            }));

        const html = await renderTemplate(
            "systems/unknownarmies2e/templates/GMinfo.hbs",
            { actors }
        );

        this.window.document.getElementById("content").innerHTML = html;
    }
}
