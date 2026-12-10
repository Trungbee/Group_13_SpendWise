// Category lists only contain active categories. When editing a record whose
// category an admin has since deactivated, add that category back so the
// select can still show it (the server lets a record keep its category).
export const withCurrentCategory = (categories, record, type) => {
    if (!record?.category_id) {
        return categories;
    }

    const isListed = categories.some(
        (category) => category.id === record.category_id
    );

    if (isListed) {
        return categories;
    }

    return [
        ...categories,
        {
            id: record.category_id,
            name: `${record.category_name} (inactive)`,
            type: type || record.type
        }
    ];
};
