const API_URL = "http://TU_IP:3000/api";

export async function guardarSesion(datos){

    const response = await fetch(`${API_URL}/sesion/completa`,{
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify(datos)
    });

    return await response.json();

}