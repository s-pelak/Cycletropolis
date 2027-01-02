// A new rider owns no bike, so a test that starts rides from the menu gives itself the three it used to start with
export const own=p=>p.addInitScript(()=>{try{if(!localStorage.getItem('cyclismo.purse'))localStorage.setItem('cyclismo.purse',JSON.stringify({xp:0,spareChange:0,bikes:['spectre','wraith','twoShoes'],wheels:['aged50','crumbly40','mild30']}));}catch{}});
