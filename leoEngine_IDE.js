const divAssetList = document.getElementById("assetList");
onIDE = true;
noFile = true;
if (!noFile) {
	dialogWelcome.showModal();
}
const dialogWelcome = document.getElementById("welcome");
const divRecentProjectsList = document.getElementById("recentProjectsList");
const fieldsetCentralField = document.getElementById("centralField");
const legendCentralLegend = document.getElementById("centralLegend");

//#region Log
const divLog = document.getElementById("log");
const buttonLogEnd = document.getElementById("logEnd");
buttonLogEnd.style.display = "none";
var logScroll = true;
function log(argText,argType="log") {
	let msg = document.createElement("div");
	msg.innerText = argText;
	msg.classList.add("log-message");
	switch (argType) {
		case "warn": msg.classList.add("warn"); break;
		case "warn": msg.classList.add("error"); break;
	}
	divLog.appendChild(msg);
	if (logScroll) {
		msg.scrollIntoView({
			behavior: "instant",
			block: "end",
			inline: "end"
		});
	}
}
function logEnd() {
	divLog.scrollTo({
		top: divLog.scrollHeight,
		behavior: "smooth"
	});
	logScroll = true;
}
function logClear() {
	divLog.innerHTML = "";
	divLog.appendChild(buttonLogEnd);
	logEnd();
	buttonLogEnd.style.display = "none";
}
divLog.addEventListener("scroll",(e)=>{
	logScroll = false;
	//defaultConsoleLog(divLog.scrollHeight);
	if (divLog.scrollHeight - divLog.scrollTop - divLog.clientHeight - 11 <= 0) {
		logScroll = true;
	}
	if (!logScroll) {
		buttonLogEnd.style.display = "block";
	} else {
		buttonLogEnd.style.display = "none";
	}
});
const defaultConsoleLog = console.log;
console.log = function(...args) {
	defaultConsoleLog.apply(console, args);
	log(args.join(" "));
};
const defaultConsoleWarn = console.warn;
console.warn = function(...args) {
	defaultConsoleWarn.apply(console, args);
	log(args.join(" "),"warn");
};
const defaultConsoleError = console.error;
console.error = function(...args) {
	defaultConsoleError.apply(console, args);
	log(args.join(" "),"error");
};
//#endregion

var arquivos = [];
var projetosRecentes = [];
var project = null;
var dom = document.implementation.createDocument(null,"leoEngineProject");
var content = {};
var contentSelected = null;
class Content {
	constructor(argHandle,argObject) {
		this.handle = argHandle;
		this.object = argObject;
		this.type = typeof argObject;
		this.file = null;
		this.elAsset = document.createElement("div");
		this.elAsset.classList.add("asset");
		this.elAsset.classList.add(this.object.constructor.name);
		this.elAsset.innerHTML = this.handle;
		this.elAsset.onclick = ()=>{
			this.select();
		}
		divAssetList.appendChild(this.elAsset);

		this.elLegend = document.createElement("button");
		this.elLegend.classList.add("tab");
		this.elLegend.innerHTML = this.handle;
		this.elLegend.onclick = (e)=>{
			if (e.target == this.elLegend) {
				this.select();
			}
		}
		this.elLegendClose = document.createElement("button");
		this.elLegendClose.innerHTML = "✖";
		this.elLegend.appendChild(this.elLegendClose);
		this.elLegendClose.onclick = (e)=>{
			if (contentSelected == this) {
				let nextSelection = this.elLegend.nextSibling;
				if (nextSelection == null) {
					nextSelection = this.elLegend.previousSibling;
				}
				if (nextSelection != null) {
					nextSelection.click(e);
				} else {
					this.deselect();
				}
			}
			legendCentralLegend.removeChild(this.elLegend);
		}

		if (!noFile) {
			this.file = project.createFile(this.type + "/" + this.handle + ".xml");
		}
		content[this.handle] = this;
	}
	select() {
		if (contentSelected!=null) {
			contentSelected.deselect();
		}
		if (this.elLegend.parentElement != legendCentralLegend) {
			legendCentralLegend.appendChild(this.elLegend);
		}
		this.elAsset.classList.add("selected");
		this.elLegend.classList.add("selected");
		contentSelected = this;
	}
	deselect() {
		this.elAsset.classList.remove("selected");
		this.elLegend.classList.remove("selected");
		contentSelected = null;
	}
}

class Project {
	constructor(argDirectoryHandle,argName) {
		this.dh = argDirectoryHandle;
		this.name = argName;
		this.xml = dom.documentElement;
		this.project = dom.createElement("project");
		this.project.setAttribute("name",this.name);
		this.xml.appendChild(this.project);
		let cenaSelecionar = this.createScene();
		this.createScene();
		this.createScene();
		cenaSelecionar.select();
	}
	async createFile(argFile,argDir = "") {
		if (!noFile) {
			let projectDirHandle = await this.dh.getDirectoryHandle(`${this.name}.leo${argDir}`, {create: true});
			let fileHandle = await projectDirHandle.getFileHandle(argFile, {create: true});
			return fileHandle;
		} else {
			return null;
		}
	}
	async createProjectFile() {
		if (!noFile) {
			let projectFile = await this.createFile("project.xml");
			let writable = await projectFile.createWritable();
			let serializer = new XMLSerializer();
			let xmlString = serializer.serializeToString(this.xml);
			await writable.write(xmlString);
			await writable.close();
		} else {
			return null;
		}
	}
	createScene(argName = "scene"+scenes.length,argWidth = 320, argHeight = 240) {
		return new Content(argName,new RenderWindow(argWidth,argHeight,this.name));
		
	}
	async createAsset(argAsset,argID) {

	}
}

async function accessLocalFolder() {
	try {
		const directoryHandle = await window.showDirectoryPicker();

		console.log(directoryHandle);

		let projectExists = false;
		
		for await (const [name, handle] of directoryHandle.entries()) {
			console.log("File/Folder Name: "+name);
			console.log("Handle Kind: "+handle.kind);
			if (handle.kind === 'file' && name.endsWith('.xml')) {
				const file = await handle.getFile();
				const text = await file.text();
				if (text.includes('<project>')) {
					projectExists = true;
					let novoProjetoAberto = new Project(directoryHandle);
					projetosRecentes.unshift({ name: novoProjetoAberto.name });
					document.cookie = `recentProjects=${encodeURIComponent(JSON.stringify(projetosRecentes))}; path=/`;
				}
			}
		}

		if (!projectExists) {
			console.log("NO PROJECT FOUND");
		} else {
			console.log("PROJECT FOUND");
		}

	} catch (error) {
		console.error('Error accessing folder:', error);
	}
}

function getRandomName() {
	const colorNames = [
		"Red", "Blue", "Green", "Yellow", "Purple", "Orange", "Pink", "Brown", "Black", "White",
		"Gray", "Cyan", "Magenta", "Lime", "Teal", "Indigo", "Violet", "Gold", "Silver", "Beige"
	];
	const techComponentNames = [
		"Resistor", "Capacitor", "Inductor", "Diode", "Transistor", "Integrated Circuit", "Relay",
		"Switch", "Connector", "Fuse", "Transformer", "Potentiometer", "Crystal Oscillator", "LED",
		"LCD Display", "Push Button", "Microcontroller", "Sensor", "Speaker", "Battery Holder", "Voltage Regulator"
	];
	const randomColor = colorNames[Math.floor(Math.random() * colorNames.length)];
	const randomTech = techComponentNames[Math.floor(Math.random() * techComponentNames.length)];
	const combinedString = `${randomColor} ${randomTech}`;
	return combinedString;
}

//#region Gerenciamento dos projetos

/* Em navegador, obter caminhos absolutos do sistema de arquivos do computador não é possível. Mas usando javascript no back-end dá
function getRecentProjectsFromCookies() {
	const cookies = document.cookie.split(';');
	for (const cookie of cookies) {
		const [key, value] = cookie.split('=').map(c => c.trim());
		if (key === 'recentProjects') {
			try {
				projetosRecentes = JSON.parse(decodeURIComponent(value));
			} catch (e) {
				projetosRecentes = [];
			}
			break;
		}
	}
}
getRecentProjectsFromCookies();
*/

/**Exibe o prompt ao usuário para criar um novo projeto, e gera a estrutura de pastas.
 */
async function createNewProject() {
	let projectName = getRandomName();
	let directoryHandle = null;
	if (!noFile) {
		projectName = window.prompt("Digite um nome para o novo projeto:", projectName);
		directoryHandle = await window.showDirectoryPicker();
		directoryHandle.getDirectoryHandle(`${projectName}.leo`, {create: true});
	}
	project = new Project(directoryHandle,projectName);
	await project.createProjectFile();
	console.log("NEW PROJECT CREATED - "+project.name);
	dialogWelcome.close();
}

if (noFile) {
	console.warn("NO FILE PROJECT ENABLED");
	createNewProject();
}
//#endregion

//accessLocalFolder();

console.log("START LeoEngineIDE - 0.0.0.1");