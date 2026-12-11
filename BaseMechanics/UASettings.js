export const UASettings = {
    get HomeBrewRule() {
        return game.settings.get("unknownarmies2e", "HomeBrewRule");
    },

    get FirstWoundPenalty() {
        return game.settings.get("unknownarmies2e", "FirstWoundPenalty");
    },

    get SecondWoundPenalty() {
        return game.settings.get("unknownarmies2e", "SecondWoundPenalty");
    }
};