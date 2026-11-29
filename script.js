const GEO_URL="https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL="https://api.open-meteo.com/v1/forecast";
const form = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const locateBtn = document.getElementById("locateBtn");
const unitBtn = document.getElementById("unitBtn");
const message = document.getElementById("message");
const weatherB1 = document.getElementById("weather");
let useCelsius=true;
let nullData=null;
//weather  code->label,, emoji, icon, theme
function describe(code, isDay){
    if(code===0) return{
        text: "Clear sky", icon: isDay ? "☀️" : "🌙", theme: isDay ? "clear-day" : "clear-night"
    };
    if(code<=2) return {
         text: "Partly cloud", icon: isDay ? "⛅" : "☁️", theme: isDay ? "clear-day" : "clear-night"
    };
    if(code===3) return {
        text: "Overcast", icon:  "☁️", theme: "cloudy"
    };

     if(code<=48) return {
        text: "Foggy", icon:  "🌫️", theme: "cloudy"
    };
     if(code<=57) return {
        text: "Drizzle", icon:  "🌦️", theme: "rain"
    };
     if(code<=67) return {
        text: "Rain", icon:  "🌧️", theme: "rain"
    };
     if(code<=77) return {
        text: "Snow", icon:  "❄️", theme: "snow"
    };
     if(code<=82) return {
        text: "Rain showers", icon:  "🌧️", theme: "rain"
    };
     if(code<=86) return {
        text: "Snow showers", icon:  "🌧️", theme: "snow"
    };
    return{
        text: "Thunderstorm", icon: "🌩️", theme: "storm"
    };
}
const toUnit=(c) => Math.round(useCelsius ? c: (c*9)/5+32);
const unitSymbol =()=> (useCelsius ? "°C" : "°F");
function setMessage(text, isError=false){
    message.textContent="text";
    message.classList.toggle("error", isError);
}
async function getWeather(lat, lon) {
    const params = new URLSearchParams({
        lattitude: lat,
        longitude: lon,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code,is_Day",
        daily: "weather_code,temperatue_2m_max,temperature_2m_min",
        timezone: "auto",
    })
const res = await fetch(`${WEATHER_URL}?${params}`);
if(!res.ok) throw new Error("Weather service is unavailable.");
return res.json();
}
async function searchCity(query) {
    const res = await fetch(`${GEO_URL}?name=${encodeURIComponent(query)}&count=1`);
    if(!res.ok) throw new Error("Could not search for that city.");
    const data=await res.json();
    if(!data.results || !data.results.length) throw new Error(`No city found for "${query}. Check the spelling and try again.`);
    const place = data.results[0];
    return{
        lat: place.lattitude, lon: place.longitude, name: [place.name, place.country].filter(Boolean).join(", ")       
    };
}
async function load(lat, lon, name) {
    setMessage("Loading weather......");
    try{
        const weather = await  getWeather(lat, lon);
        lastData = {name,weather};
        render();
        setMessage("");
    } catch (err) {
        setMessage(err.message || "Something went wrong. Try again.", true);
    }
}
function render(){
    const {name, weather} = lastData;
    const c = weather.current; 
    const info = describe(c.weather_code, c.is_Day===1);
    document.body.dataset.theme = info.theme;
    document.getElementById("city").textContent=name;
    document.getElementById("description").textContent=info.text;
    document.getElementById("icon").textContent=info.icon;
    document.getElementById("temp").textContent=`${toUnit(c.temperature_2m)}°`;
    document.getElementById("feels").textContent=`${toUnit(c.apparent_temperature)}°`;
    document.getElementById("humidity").textContent=`${c.relative_humidity_2m}%`;
    document.getElementById("wind").textContent=`${Math.round(c.wind_speed_10m)}km/hr`;
    unitBtn,textContent = unitSymbol();
    const d=weather.daily;
    const list=document.getElementById("forecast");
    list.innerHTML="";
    //Inder 0 is today, so show the next 5 days
    for(let i=1; i<=5; i++){
        const day=new Date(d.time[i]+"T00:00:00").toLocaleDateString(underfined, {weekday: "short"});
        const li=document.createElement("li");
        li.innerHTML= `
        <span class="day">${day}</span> 
        <span class="f-icon">${describe(d.weather_code[i], true).icon}</span> 
        <b>${toUnit(d.temperature_2m_max[1])}°</b>
        <span class="lo">${d.temperature_2m_min[i]}°</span>
        `
        list.appendChild(li);
    }
    weatherE1.hidden=false;
}
form.addEventListener("submit", async(e)=>{
    e.preventDefault();
    const query = cityInput.value.trim();
    if(!query) return;
    try{
       const place = await searchCity(query);
       await load(place.lat, place.lon, place.name);
    }catch(err){
        setMessage(err.message || "Something went wrong. Try again.", true);
    }
});
locateBtn.addEventListener("click", ()=>{
    if(!navigator.geolocation){
        setMessage("Your browser does'nt support location. Search for a city instead.", true);
        return;
    }
    setMessage("Finding your location.....");
    navigator.geolocation.getCurrentPosition(
        (pos)=>load(pos.coords.lattitude, pos.coords.longitude, "Your location"),
        ()=>setMessage("Location access was blocked. Allow it in your browser or search for a city.", true)
    );
});
unitBtn.addEventListener("click", ()=>{
      useCelsius = !useCelsius;
      if(lastData) render();
});
//show a default city on first load
searchCity("Karachi").then((p)=>load(p.lat, p.lon, p.name)).catch(()=>{});
