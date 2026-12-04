package com.colorjoy.api.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "coloring_books")
public class ColoringBook {
    @Id
    private String id;
    private String title;
    private String category;
    @Column(name = "age_range")
    private String ageRange;
    private String description;
    @Column(name = "printable_pdf_key")
    private String printablePdfKey;
    private boolean published;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getAgeRange() { return ageRange; }
    public void setAgeRange(String ageRange) { this.ageRange = ageRange; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPrintablePdfKey() { return printablePdfKey; }
    public void setPrintablePdfKey(String printablePdfKey) { this.printablePdfKey = printablePdfKey; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
}