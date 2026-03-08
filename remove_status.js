db.users.updateMany(
    { "Status": { $exists: true } },
    { $unset: { "Status": "" } }
);
print("Removed duplicate Status field from users");
