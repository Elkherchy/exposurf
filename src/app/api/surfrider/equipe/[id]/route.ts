/** Immediate deletion was replaced by the controlled departure workflow. */
export async function DELETE() {
  return Response.json({ error: "Planifiez le départ ou coupez l’accès depuis Équipage." }, { status: 410 });
}
