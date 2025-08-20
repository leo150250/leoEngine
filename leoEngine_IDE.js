const dialogWelcome = document.getElementById("welcome");
const divRecentProjectsList = document.getElementById("recentProjectsList");
dialogWelcome.showModal();
var arquivos = [];
var projetosRecentes = [];
var project = null;


class Project {
	constructor(argDirectoryHandle,argName) {
		this.dh = argDirectoryHandle;
		this.name = argName;
	}
	async createFile(argFile,argDir = "") {
		let projectDirHandle = await this.dh.getDirectoryHandle(`${this.name}.leo${argDir}`, {create: true});
		let fileHandle = await projectDirHandle.getFileHandle(argFile, {create: true});
		return fileHandle;
	}
	async createProjectFile() {
		let projectFile = await this.createFile("project.xml");
		let writable = await projectFile.createWritable();
		let serializer = new XMLSerializer();
		let xmlString = serializer.serializeToString(this.createXML());
		await writable.write(xmlString);
		await writable.close();
	}
	createXML() {
		let XML = document.implementation.createDocument(null,"leoEngineProject");
		return XML;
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
	let projectName = window.prompt("Digite um nome para o novo projeto:", getRandomName());
	let directoryHandle = await window.showDirectoryPicker();
	directoryHandle.getDirectoryHandle(`${projectName}.leo`, {create: true});
	project = new Project(directoryHandle,projectName);
	await project.createProjectFile();
	console.log("Pronto!");
	dialogWelcome.close();
}
//#endregion

//accessLocalFolder();