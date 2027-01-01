package com.curable.service.dto;

import java.io.Serializable;

public class DiseaseMasterDTO implements Serializable {

	private static final long serialVersionUID = 1L;
	private Long id;
	private String name;
	private String description;

	public DiseaseMasterDTO() {
	}

	public DiseaseMasterDTO(Long id, String name) {
		this.id = id;
		this.name = name;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String description) {
		this.description = description;
	}

	public String toString() {
		return "DiseaseMasterDTO [" + "id=" + id + "name=" + name + "description=" + description + "]";
	}
}
