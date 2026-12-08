export function recalc(html, ctx){

    console.log(ctx);
    let WindowDifficult = 0;
    let WindowShift = 0;
    for (let i = 0; i < ctx.WindowEffects.length; i++) {
        WindowDifficult = Number(WindowDifficult) + Number(ctx.WindowEffects[i].difficult);
        WindowShift = Number(WindowShift) + Number(ctx.WindowEffects[i].shift);
    }

    //console.log(WindowDifficult);
    //console.log(WindowShift);

    const newsuccess = ctx.success - ctx.difficult - WindowDifficult + ctx.shift + WindowShift + ctx.Buffs - ctx.deBuffs;
    if (newsuccess < 0) ctx.success = 0;
    if (newsuccess > 99) ctx.success = 99;
    const fail = 100 - ctx.critFail - newsuccess - ctx.partial - ctx.critSuccess - ctx.difficult - WindowDifficult;

    if (ctx.Skill == false) {
        console.log(ctx.actor.system.MainCharacteristics[ctx.item]);
        ctx.b1 = ctx.actor.system.MainCharacteristics[ctx.item] + ctx.shift + ctx.Buffs + WindowShift - ctx.deBuffs;
    }
    else ctx.b1 = ctx.item.system.value + ctx.shift + ctx.Buffs + WindowShift - ctx.deBuffs;

    if (ctx.b1 < 0) ctx.b1 = 0;
    if (ctx.b1 > 99) ctx.success = 99;
            
    let UIclip1 = 0;
    let UIclip2 = 0;
    let UIclip3 = 0;
    let UIclip4 = 0;
    //console.log("Fail ", fail, " Succes ", newsuccess, " Partial ", partial);

    if (((ctx.difficult - ctx.critSuccess) < 2) && (ctx.difficult != 0)){
        UIclip1 = 2;
    }

    if (ctx.difficult+WindowDifficult > 0) ShowHideDifficult(true, html);
    else ShowHideDifficult(false, html)

    html.find(".difficulty-value").css("width", `${ctx.difficult+WindowDifficult+UIclip1}%`).text(ctx.difficult+WindowDifficult);
    html.find(".difficulty-bar").css("width", `${ctx.difficult+WindowDifficult}%`);
    html.find(".success-value").css("width", `${newsuccess}%`).text(ctx.b1);
    html.find(".success-bar").css("width", `${newsuccess}%`);
    html.find(".partial-value").css("width", `${ctx.partial}%`);
    html.find(".partial-bar").css("width", `${ctx.partial}%`);
    html.find(".fail-value").css("width", `${fail-3}%`);
    html.find(".fail-bar").css("width", `${fail}%`);
}

export function ShowHidePartial(Show, html){
    if (Show == true){
        html.find(".partial-value").css("visibility", "visible");
        html.find(".partial-bar").css("visibility", "visible");
    }
    else{
        html.find(".partial-value").css("visibility", "hidden");
        html.find(".partial-bar").css("visibility", "hidden");
    }
}

export function ShowHideDifficult(Show, html){
    if (Show == true){
        html.find(".difficulty-bar").css("visibility", "visible");
        html.find(".difficulty-value").css("visibility", "visible");
    }
    else{
        html.find(".difficulty-bar").css("visibility", "hidden");
        html.find(".difficulty-value").css("visibility", "hidden");
    }
}