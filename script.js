async function sendGraph() {
  const input = document.getElementById("edgesInput").value;

  const edges = input
    .split(",")
    .map(edge => edge.trim())
    .filter(edge => edge.length > 0);

  const output = document.getElementById("output");
  output.textContent = "Loading...";

  try {
    const response = await fetch("https://sit-fullstack-graph-api.onrender.com/api/graph", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ edges })
    });

    const data = await response.json();
    output.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    output.textContent = "API call failed. Make sure backend server is running.";
  }
}