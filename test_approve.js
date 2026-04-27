const fetch = require('node-fetch');

async function test() {
  // 1. Get employees
  console.log("Fetching employees...");
  const res = await fetch('http://localhost:5001/api/employees');
  const employees = await res.json();
  console.log("Employees:", employees.length);
  const pendingEmp = employees.find(e => e.status === 'pending');
  
  if (!pendingEmp) {
    console.log("No pending employees to approve.");
    return;
  }
  
  console.log("Found pending employee:", pendingEmp.name, pendingEmp.id);
  
  // 2. Approve employee
  const updatedEmpData = { ...pendingEmp, status: 'active' };
  console.log("Sending PUT request...");
  const putRes = await fetch(`http://localhost:5001/api/employees/${pendingEmp.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatedEmpData)
  });
  
  console.log("PUT status:", putRes.status);
  const putJson = await putRes.json();
  console.log("PUT response:", putJson);
}

test().catch(console.error);
